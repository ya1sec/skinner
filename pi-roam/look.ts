// Reads the colours out of a picture, on the person's own machine, so there is a first draft before the agent has
// answered. The picture is redrawn on the way, so nothing hidden in the file travels on.

import { type Measured, PICTURE_MAX } from "./contract.ts";
import { contrast, hex, luminance, oklch } from "./engine/recipe.js";

/** A picture as the panel holds it until it is saved: a small copy to show, a large one for the agents, its pixels. */
export type Picture = {
	readonly title: string;
	readonly thumb: string;
	readonly data: string;
	readonly pixels: Uint8ClampedArray;
};

/** The longest side of the copy shown, and of the one the agents get. */
const THUMB = 320;
const LARGE = 1400;
/** The square a picture is read at for its colours. */
const GRID = 72;

/** Reads `blob` as a picture; throws where the browser cannot. */
export async function readPicture(blob: Blob, name = ""): Promise<Picture> {
	const bitmap = await createImageBitmap(blob);
	try {
		const small = canvas(GRID, GRID);
		const pen = small.getContext("2d", { willReadFrequently: true });
		if (pen === null) throw new Error("no canvas");
		pen.drawImage(bitmap, 0, 0, GRID, GRID);
		const draw = (longest: number, type: string, quality: number) => {
			const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
			const copy = canvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
			const on = copy.getContext("2d");
			if (on === null) throw new Error("no canvas");
			// A JPEG has no see-through: white, as most pages would show it
			on.fillStyle = "#fff";
			on.fillRect(0, 0, copy.width, copy.height);
			on.drawImage(bitmap, 0, 0, copy.width, copy.height);
			return copy.toDataURL(type, quality);
		};
		// A busy picture weighs more than there is room for at the first try
		const large = () => {
			for (const [longest, quality] of [[LARGE, 0.86], [LARGE, 0.7], [1_100, 0.7], [900, 0.6]] as const) {
				const data = draw(longest, "image/jpeg", quality).split(",")[1] ?? "";
				if (data.length <= PICTURE_MAX) return data;
			}
			return draw(600, "image/jpeg", 0.6).split(",")[1] ?? "";
		};
		return {
			title: name.replace(/\.\w+$/, "").slice(0, 200),
			thumb: draw(THUMB, "image/jpeg", 0.78),
			data: large(),
			pixels: pen.getImageData(0, 0, GRID, GRID).data,
		};
	} finally {
		bitmap.close();
	}
}

function canvas(width: number, height: number): HTMLCanvasElement {
	return Object.assign(document.createElement("canvas"), { width, height });
}

type Point = readonly [L: number, a: number, b: number, red: number, green: number, blue: number];

const hexOf = (rgb: readonly number[]) =>
	`#${rgb.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;

/** How far two colours are apart; hue counts for more than lightness. */
const apart = (a: readonly number[], b: readonly number[]) =>
	(a[0]! - b[0]!) ** 2 + 4 * ((a[1]! - b[1]!) ** 2 + (a[2]! - b[2]!) ** 2);

/** The colours that matter in `pictures`, by area. Nearby ones are joined in a space that matches the eye. */
export function measure(pictures: readonly Pick<Picture, "pixels">[], want = 8): Measured[] {
	const points: Point[] = [];
	for (const { pixels } of pictures)
		for (let i = 0; i < pixels.length; i += 4) {
			if (pixels[i + 3]! <= 200) continue;
			const rgb = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!] as const;
			const [L, C, H] = oklch(hexOf(rgb));
			points.push([L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180), ...rgb]);
		}
	const middle = points[points.length >> 1];
	if (middle === undefined) return [];
	let seeds: (readonly number[])[] = [middle];
	while (seeds.length < want + 4) {
		let best = middle;
		let far = -1;
		for (let i = 0; i < points.length; i += 7) {
			const distance = Math.min(...seeds.map((seed) => apart(seed, points[i]!)));
			if (distance > far) {
				far = distance;
				best = points[i]!;
			}
		}
		if (far < 0.0009) break;
		seeds.push(best);
	}
	let groups: Point[][] = [];
	for (let round = 0; round < 8; round++) {
		groups = seeds.map(() => []);
		for (const point of points) {
			let at = 0;
			let near = Number.POSITIVE_INFINITY;
			for (let i = 0; i < seeds.length; i++) {
				const distance = apart(seeds[i]!, point);
				if (distance < near) {
					near = distance;
					at = i;
				}
			}
			groups[at]!.push(point);
		}
		seeds = groups.map((group, i) =>
			group.length === 0 ? seeds[i]! : [0, 1, 2].map((k) => group.reduce((sum, p) => sum + p[k]!, 0) / group.length),
		);
	}
	return groups
		.flatMap((group, i) => {
			if (group.length === 0) return [];
			// The colour itself is taken from the middle of the group, so an edge between two colours does not grey it
			const near = [...group].sort((a, b) => apart(a, seeds[i]!) - apart(b, seeds[i]!));
			const core = near.slice(0, Math.max(1, group.length >> 2));
			const rgb = [3, 4, 5].map((k) => core.reduce((sum, p) => sum + p[k]!, 0) / core.length);
			return [{ hex: hexOf(rgb), share: group.length / points.length }];
		})
		.filter(({ share }) => share > 0.004)
		.sort((a, b) => b.share - a.share)
		.slice(0, want);
}

/**
 * A first recipe from colours alone: the biggest calm area is the page, what stands out most from it the text, the
 * liveliest the accent. The other mode is worked out from it.
 */
export function firstDraft(colors: readonly Measured[], name: string) {
	const known = colors.map((color) => ({ ...color, lch: oklch(color.hex) }));
	const calm = ({ share, lch }: (typeof known)[number]) =>
		share * (lch[1] < 0.09 ? 1 : 0.25) * (Math.abs(lch[0] - 0.55) + 0.25);
	const ground = [...known].sort((a, b) => calm(b) - calm(a))[0];
	if (ground === undefined) return undefined;
	const rest = known.filter((color) => color !== ground);
	const ink = [...rest].sort((a, b) => contrast(b.hex, ground.hex) - contrast(a.hex, ground.hex))[0];
	const live = ({ share, lch }: (typeof known)[number]) => lch[1] * Math.sqrt(share + 0.01);
	const lively = rest.filter((color) => color !== ink || rest.length < 2).sort((a, b) => live(b) - live(a))[0];
	const mode = luminance(ground.hex) > 0.22 ? "light" : "dark";
	const readable = ink !== undefined && contrast(ink.hex, ground.hex) >= 7;
	return {
		name: name.trim().slice(0, 40) || "New skin",
		colors: {
			accent: "fixed",
			[mode]: {
				ground: hex(ground.hex),
				ink: readable ? ink.hex : mode === "light" ? "#1a1a1a" : "#f1f1ef",
				accent: hex((lively ?? ink ?? ground).hex),
			},
		},
	};
}
