// The types of recipe.js, which is Skinner's own file, copied unchanged (see README, "One recipe, two apps").

export type Mode = "light" | "dark";

/** The colours of one mode a recipe may give: three needed, the rest worked out when left out. */
export type Given = { readonly ground: string; readonly ink: string; readonly accent: string } & {
	readonly [name in GivenColor]?: string;
};
type GivenColor =
	| "panel"
	| "card"
	| "lift"
	| "mine"
	| "onMine"
	| "theirs"
	| "asked"
	| "inset"
	| "field"
	| "knob"
	| "soft"
	| "link"
	| "toggle"
	| "focus"
	| "good"
	| "warn"
	| "bad";

/** A complete recipe, as `normalize` answers it: every field there, checked and in range. */
export type Recipe = {
	readonly name: string;
	readonly feels: string;
	readonly rules?: string[];
	readonly from?: { readonly title: string; readonly url: string }[];
	/** `only` is read by `modes.ts`, not by `recipe.js`: the skin has this mode alone. */
	readonly colors: { readonly accent: "fixed" | "bot"; readonly only?: Mode } & Record<Mode, Given>;
	readonly type: {
		readonly sans: string;
		readonly mono: string;
		readonly title?: string;
		readonly caps?: boolean;
		readonly size: number;
		readonly reading: number;
		readonly weight: number;
		readonly strong: number;
		readonly tracking: number;
		readonly titleSize: number;
		readonly titleWeight: number;
	};
	readonly shape: {
		readonly radius: number;
		readonly bubble: number;
		readonly edge: number;
		readonly line: number;
		readonly buttons: "pill" | "round" | "square";
		readonly controls: "filled" | "outlined";
		readonly primary: "ink" | "accent";
		readonly active: "fill" | "bar" | "invert";
		readonly title: "pill" | "bar" | "plain";
		readonly depth: "none" | "soft" | "hard" | "glow" | "raised" | "paper";
		readonly sheets: boolean;
	};
	readonly chat: {
		readonly mine: "bubble" | "tint" | "outline" | "rule" | "plain";
		readonly theirs: "bubble" | "card" | "plain";
	};
	readonly space: number;
	readonly faces: "hermes" | "toys" | "marks" | "none";
	readonly icons: "hermes" | "line";
	readonly motion: "still" | "quiet" | "springy";
	readonly paper: "plain" | "dots" | "grid" | "lines" | "grain" | "wash";
	/** Extra rules as they were written. Only `cleanCSS` may turn them into something a page takes. */
	readonly css?: string;
};

/** Every colour of one mode, given or worked out. `q2` to `q4` are strengths of the ink for quieter text. */
export type Palette = Record<
	| "ground"
	| "ink"
	| "accent"
	| "onAccent"
	| "panel"
	| "card"
	| "lift"
	| "theirs"
	| "asked"
	| "onAsked"
	| "askedWell"
	| "inset"
	| "field"
	| "knob"
	| "mine"
	| "onMine"
	| "link"
	| "toggle"
	| "onToggle"
	| "focus"
	| "good"
	| "warn"
	| "bad"
	| "soft",
	string
> & {
	readonly q2: number;
	readonly q3: number;
	readonly q4: number;
	/** The same strengths on a request, whose ground may need more. */
	readonly a2: number;
	readonly a3: number;
	readonly a4: number;
};

/** What each field with a list may be, by its path. */
export const CHOICES: Readonly<Record<string, readonly string[]>>;
/** The least, the most and the usual of each number, by its path. */
export const RANGES: Readonly<Record<string, readonly [number, number, number]>>;
export const COLORS: readonly string[];

export function normalize(input: unknown): { readonly recipe: Recipe; readonly notes: readonly string[] };
export function palette(recipe: Recipe, mode: Mode): Palette;
export function audit(
	recipe: Recipe,
): readonly { readonly mode: Mode; readonly what: string; readonly ratio: number; readonly want: number }[];
/** What misses its contrast, in words. */
export function hardToRead(recipe: Recipe): readonly string[];
export function mix(a: string, b: string, t: number): string;
export function contrast(a: string, b: string): number;
export function luminance(color: string): number;
/** Lightness 0 to 1, colourfulness, and hue in degrees. */
export function oklch(color: string): [number, number, number];
export function hex(value: unknown): string | null;
export function slug(name: unknown): string;
export function readable(color: string, grounds: readonly string[], want?: number): string;
export function stack(font: string, kind?: "mono"): string;
/** Extra rules with everything taken out that asks for something from elsewhere, writes words, or takes the window. */
export function cleanCSS(css: string): { readonly css: string; readonly dropped: readonly string[] };
/** Whether a selector could ever pick `element`. */
export function lands(selector: string, element: Element): boolean;
