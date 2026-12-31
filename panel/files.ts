// Skins as files: a recipe on its way out and in, and a skin as a plugin of its own that needs no Skinner.

import type { JsonValue } from "@earendil-works/pi-roam/v1";
import { extraCSS } from "../engine/extra.ts";
import { type Mode, type Recipe, slug } from "../engine/recipe.js";
import { facesCSS, type FontFile, lookCSS } from "../engine/skin.ts";
import inter from "../fonts/inter.woff2?url";
import { HELD, HOLD, MARK } from "../remembered.ts";

/** Hands the person a file. */
export function download(name: string, type: string, ...parts: BlobPart[]): void {
	const url = URL.createObjectURL(new Blob(parts, { type }));
	const link = Object.assign(document.createElement("a"), { href: url, download: name });
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** The recipe as a file Skinner reads, here and in Hermes. */
export function saveRecipe(recipe: Recipe): void {
	download(`${slug(recipe.name) || "skin"}.json`, "application/json", `${JSON.stringify(recipe, null, 2)}\n`);
}

/** The largest file looked at as a recipe. */
const RECIPE_MAX = 2_000_000;

/** The recipe in `file`: a recipe itself, or a skin Skinner for Hermes or this one saved as a plugin. */
export async function openRecipe(file: File): Promise<JsonValue | undefined> {
	if (file.size > RECIPE_MAX) return undefined;
	const text = await file.text();
	const inside = /const RECIPE = (\{.*\});?\r?\n/.exec(text)?.[1];
	try {
		const json = JSON.parse(inside ?? text) as JsonValue;
		return json !== null && typeof json === "object" && !Array.isArray(json) && "colors" in json ? json : undefined;
	} catch {
		return undefined;
	}
}

/** Whether a file is one to open as a skin, not to look at as a picture. */
export function isRecipe(file: File): boolean {
	return /\.(json|js|ts)$/i.test(file.name) || file.type === "application/json";
}

/**
 * The skin as a small plugin of its own: its two stylesheets, a head script so the first frame wears them, and nothing
 * else. Its fonts travel inside it, so it asks nothing of the network.
 */
export async function savePlugin(recipe: Recipe, files: readonly FontFile[]): Promise<void> {
	const name = slug(recipe.name) || "skin";
	const needsInter = [recipe.type.sans, recipe.type.title, recipe.type.mono].includes("Inter");
	const face = needsInter ? `data:font/woff2;base64,${await base64Of(inter)}` : "";
	const css = facesCSS(recipe, { inter: face, files }) + lookCSS(recipe, extraCSS(recipe.css).css);
	const id = `skin.${name}`;
	const manifest = {
		$schema: "https://pi.dev/schemas/pi-roam-plugin.schema.json",
		name: id,
		version: "1.0.0",
		title: recipe.name,
		description: recipe.feels || `${recipe.name}, a skin for Pi Roam. Made with Skinner.`,
	};
	const text = (value: unknown) => `${JSON.stringify(value, null, "\t")}\n`;
	const folder = `${name}-skin`;
	const zip = stored([
		[`${folder}/plugin.json`, text(manifest)],
		[`${folder}/package.json`, text(packageOf(`${name}-skin`, manifest.description))],
		[`${folder}/README.md`, readme(recipe, folder)],
		[`${folder}/recipe.ts`, `// The skin itself. Skinner opens this file to change it.\nconst RECIPE = ${JSON.stringify(recipe)};\nexport default RECIPE;\n`],
		[`${folder}/skin.ts`, `// Made by Skinner from recipe.ts: both modes, for the whole app.\nexport const CSS = ${JSON.stringify(css)};\n`],
		[`${folder}/web.tsx`, (recipe.colors.only === undefined ? WEB : webOf(recipe.colors.only)).replaceAll("__ID__", id)],
		[`${folder}/server.ts`, SERVER.replaceAll("__ID__", id)],
	]);
	download(`${folder}.zip`, "application/zip", zip);
}

const packageOf = (name: string, description: string) => ({
	name,
	version: "1.0.0",
	description,
	keywords: ["pi-roam-plugin"],
	type: "module",
	peerDependencies: { "@earendil-works/pi-roam": "^1.12.0" },
});

const readme = ({ name, feels, colors }: Recipe, folder: string) => `# ${name}

${feels === "" ? `${name}, a skin for Pi Roam.` : feels}

Install it from the folder this file is in:

\`\`\`sh
pi-roam plugin install ./${folder}
\`\`\`

${colors.only === undefined ? "" : `This skin is ${colors.only} only, whatever theme is chosen. `}The app wears it while the plugin is on. \`pi-roam plugin off skin.${slug(name) || "skin"}\` takes it off again.

Made with Skinner. To change it, open \`recipe.ts\` in Skinner.
`;

const WEB = `// Wears the skin while the plugin is on, and leaves nothing behind when it goes.

import { contribute, defineFacet } from "@earendil-works/pi-roam/v1";
import { CSS } from "./skin.ts";

export default defineFacet((host) => {
	contribute(host, "__ID__.page", (self) => {
		self.open(
			async () => {
				const sheet = new CSSStyleSheet();
				sheet.replaceSync(CSS);
				document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
				document.documentElement.setAttribute("${MARK}", "");
				return sheet;
			},
			(sheet) => {
				document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== sheet);
				document.documentElement.removeAttribute("${MARK}");
			},
		);
	});
});
`;

/** The same for a skin with one mode, which the page is held in meanwhile. */
const webOf = (only: Mode) =>
	WEB.replace("export default", `// This skin has one mode. The page stays in it whatever the theme says, and goes back to that after.\nconst HELD = Symbol.for(${JSON.stringify(HELD)});\nconst page = globalThis as any;\nconst hold = ${HOLD.replace("(mode) =>", "(mode: string) =>").replace("const hold = {", "const hold: any = {")};\n\nexport default`)
		.replace("				return sheet;", `				return { sheet, held: page[HELD] === undefined ? Object.assign(hold(${JSON.stringify(only)}), { by: "__ID__" }) : undefined };`)
		.replace("(sheet) => {\n", `({ sheet, held }) => {
				if (held !== undefined && page[HELD] === held) {
					held.observer.disconnect();
					page[HELD] = undefined;
					if (held.wanted === null) document.documentElement.removeAttribute("data-color-scheme");
					else document.documentElement.setAttribute("data-color-scheme", held.wanted);
				}
`);

const SERVER = `// Lets the page draw the fonts that are inside the skin's stylesheet.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { Http } from "@earendil-works/pi-roam/v1/server";

export default defineFacet((_host, self) => {
	self.contribute(Http, { csp: { "font-src": ["data:"] } });
});
`;

async function base64Of(url: string): Promise<string> {
	const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
	let text = "";
	for (let at = 0; at < bytes.length; at += 32_768) text += String.fromCharCode(...bytes.subarray(at, at + 32_768));
	return btoa(text);
}

/** A zip of text files, stored as they are. */
export function stored(files: readonly (readonly [name: string, text: string])[]): Uint8Array<ArrayBuffer> {
	const encoder = new TextEncoder();
	const parts: Uint8Array[] = [];
	const index: Uint8Array[] = [];
	let at = 0;
	const { time, day } = stamp(new Date());
	for (const [name, text] of files) {
		const title = encoder.encode(name);
		const body = encoder.encode(text);
		const sum = crc(body);
		// Bit 11: the name is UTF-8
		const shared = [20, 0x0800, 0, time, day] as const;
		const head = record(30, (view) => {
			view.setUint32(0, 0x04034b50, true);
			shared.forEach((value, i) => view.setUint16(4 + i * 2, value, true));
			view.setUint32(14, sum, true);
			view.setUint32(18, body.length, true);
			view.setUint32(22, body.length, true);
			view.setUint16(26, title.length, true);
		});
		index.push(
			record(46, (view) => {
				view.setUint32(0, 0x02014b50, true);
				view.setUint16(4, 20, true);
				shared.forEach((value, i) => view.setUint16(6 + i * 2, value, true));
				view.setUint32(16, sum, true);
				view.setUint32(20, body.length, true);
				view.setUint32(24, body.length, true);
				view.setUint16(28, title.length, true);
				view.setUint32(42, at, true);
			}),
			title,
		);
		parts.push(head, title, body);
		at += head.length + title.length + body.length;
	}
	const size = index.reduce((sum, part) => sum + part.length, 0);
	const end = record(22, (view) => {
		view.setUint32(0, 0x06054b50, true);
		view.setUint16(8, files.length, true);
		view.setUint16(10, files.length, true);
		view.setUint32(12, size, true);
		view.setUint32(16, at, true);
	});
	const all = [...parts, ...index, end];
	const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
	let to = 0;
	for (const part of all) {
		out.set(part, to);
		to += part.length;
	}
	return out;
}

function record(size: number, fill: (view: DataView) => void): Uint8Array {
	const bytes = new Uint8Array(size);
	fill(new DataView(bytes.buffer));
	return bytes;
}

function stamp(now: Date): { readonly time: number; readonly day: number } {
	return {
		time: (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1),
		day: ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(),
	};
}

function crc(bytes: Uint8Array): number {
	let sum = 0xffffffff;
	for (const byte of bytes) {
		sum ^= byte;
		for (let bit = 0; bit < 8; bit++) sum = (sum >>> 1) ^ (sum & 1 ? 0xedb88320 : 0);
	}
	return (sum ^ 0xffffffff) >>> 0;
}
