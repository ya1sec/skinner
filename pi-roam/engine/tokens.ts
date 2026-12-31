// A recipe as Roam's own design tokens: every colour the app draws comes from about 160 `--semantic-color-*`
// properties, so most of a skin is saying each one once, for light and dark together (`light-dark()`).
//
// The sizes of controls are left as they are, because layouts are worked out from them.

import type { Mode, Palette, Recipe } from "./recipe.js";
import { contrast, mix, readable, stack } from "./recipe.js";
import { type Heights, heights } from "./depth.ts";
import { palette } from "./modes.ts";
import { HUES } from "./signs.ts";

/** One value for each mode. */
export type Pair = Record<Mode, string>;

/** Both palettes of a recipe and the few ways colours are made from them. */
export function colors(recipe: Recipe) {
	const both: Record<Mode, Palette> = { light: palette(recipe, "light"), dark: palette(recipe, "dark") };
	const pair = (of: (p: Palette, mode: Mode) => string): Pair => ({
		light: of(both.light, "light"),
		dark: of(both.dark, "dark"),
	});
	return {
		both,
		pair,
		/** A palette colour, as CSS. */
		of: (key: Exclude<keyof Palette, `q${2 | 3 | 4}` | `a${2 | 3 | 4}`>) => css(pair((p) => p[key])),
		/** The ink at a strength, 0 to 1: the only gray there is. */
		ink: (light: number, dark = light) => css(pair((p, mode) => alpha(p.ink, mode === "light" ? light : dark))),
		/** Any palette colour at a strength. */
		tint: (key: "accent" | "good" | "warn" | "bad" | "focus", light: number, dark = light) =>
			css(pair((p, mode) => alpha(p[key], mode === "light" ? light : dark))),
	};
}

/** A pair as one CSS colour. */
export const css = (pair: Pair): string =>
	pair.light === pair.dark ? pair.light : `light-dark(${pair.light}, ${pair.dark})`;

const alpha = (color: string, share: number): string => `rgb(from ${color} r g b / ${round(share)})`;
const round = (n: number): number => Number(n.toFixed(4));
/** Pixels of a recipe as rem, so the person's text size still scales everything. */
export const rem = (px: number): string => `${round(px / 16)}rem`;

/** How strong the wash of news is, and of what is marked inside it: a changed line in a diff, and its changed word. */
const WASH = { light: 0.08, dark: 0.12 } as const;
const MARKED = { light: 0.12, dark: 0.17 } as const;
/** One wash over another. */
const twice = (mode: Mode): number => 1 - (1 - WASH[mode]) * (1 - MARKED[mode]);

/** Every token the skin says, by its name without `--semantic-`. */
export function tokens(recipe: Recipe): Record<string, string> {
	const c = colors(recipe);
	const { ink, of, pair, tint } = c;
	const primary = recipe.shape.primary === "ink" ? pair((p) => p.ink) : pair((p) => p.toggle);
	const onPrimary = recipe.shape.primary === "ink" ? pair((p) => p.ground) : pair((p) => p.onToggle);
	const stepped = (base: Pair, toward: Pair, t: number) =>
		css({ light: mix(base.light, toward.light, t), dark: mix(base.dark, toward.dark, t) });
	/** Everything the skin's ink is set on: the page, the rail, raised cards, a chosen row, a changed line. */
	const under = (p: Palette, mode: Mode): readonly string[] =>
		[
			p.ground,
			p.panel,
			p.lift,
			mix(p.panel, p.ink, 0.07),
			mix(p.ground, p.good, WASH[mode]),
			mix(p.ground, p.bad, WASH[mode]),
		].filter((ground) => contrast(p.ink, ground) >= 4.5);
	const quiet = css(pair((p, mode) => readable(mix(p.ground, p.ink, p.q3), under(p, mode))));
	/** A colour of code, still read where a changed word is marked in a diff. */
	const code = (color: (p: Palette) => string) =>
		css(
			pair((p, mode) =>
				readable(color(p), [
					p.ground,
					p.inset,
					mix(p.ground, p.good, twice(mode)),
					mix(p.ground, p.bad, twice(mode)),
				]),
			),
		);
	const loud = css(pair((p) => mix(p.ground, p.ink, p.q2)));
	const edge = recipe.shape.edge;
	const stand = standing(recipe);
	const flow = (rem: number) => `${round(rem * recipe.space)}rem`;

	const out: Record<string, string> = {
		// Grounds
		"color-background-canvas": of("ground"),
		"color-background-surface": of("panel"),
		"color-background-activity": ink(0.04),
		"color-background-skeleton": ink(0.07),
		"color-background-backdrop": "light-dark(rgb(24 24 27 / .16), rgb(0 0 0 / .5))",

		// Fills: gray is always the ink, thinned
		"color-background-fill-secondary": ink(0.045, 0.07),
		"color-background-fill-secondary-hover": ink(0.065, 0.1),
		"color-background-fill-secondary-active": ink(0.09, 0.13),
		"color-background-fill-primary": css(primary),
		"color-background-fill-primary-hover": stepped(primary, onPrimary, 0.14),
		"color-background-fill-primary-active": stepped(primary, onPrimary, 0.24),
		"color-background-fill-primary-neutral": css(primary),
		"color-background-fill-primary-neutral-hover": stepped(primary, onPrimary, 0.14),
		"color-background-fill-primary-neutral-active": stepped(primary, onPrimary, 0.24),
		"color-text-on-primary-fill": css(onPrimary),
		"color-background-fill-inverse": of("ink"),
		"color-background-fill-inverse-hover": stepped(
			pair((p) => p.ink),
			pair((p) => p.ground),
			0.12,
		),
		"color-background-fill-inverse-active": stepped(
			pair((p) => p.ink),
			pair((p) => p.ground),
			0.2,
		),
		"color-text-on-inverse-fill": of("ground"),

		// What is switched on
		"color-background-fill-selected": of("toggle"),
		"color-background-fill-selected-hover": css(pair((p) => mix(p.toggle, p.ink, 0.1))),
		"color-background-fill-selected-active": css(pair((p) => mix(p.toggle, p.ink, 0.2))),
		"color-icon-on-selected-fill": css(pair((p) => (contrast(p.toggle, "#ffffff") >= 3 ? "#ffffff" : p.onToggle))),
		"color-background-switch": ink(0.2, 0.26),
		"color-background-switch-hover": ink(0.26, 0.32),
		"color-background-switch-knob": "#ffffff",

		// Words
		"color-text-primary": of("ink"),
		"color-text-secondary": quiet,
		"color-text-on-secondary-fill": loud,
		"color-text-link": of("link"),
		"color-text-information": of("ink"),
		"color-icon-information": of("accent"),
		"color-icon-secondary": quiet,

		// Lines
		"color-border-edge": ink(edge, edge * 1.35),
		"color-border-secondary": ink(edge * 1.1, edge * 1.35),
		"color-border-primary": ink(0.46, 0.42),
		"color-border-information": of("focus"),
		"color-focus-ring": of("focus"),
		"color-focus-halo": tint("focus", 0.32, 0.45),

		// Code: words stay ink, and only what is data takes a color
		"color-text-code": of("ink"),
		"color-text-code-comment": quiet,
		"color-text-code-punctuation": loud,
		"color-text-code-keyword": code((p) => p.link),
		"color-text-code-string": code((p) => p.good),
		"color-text-code-number": code((p) => p.warn),
		"color-text-code-function": of("ink"),
		"color-text-code-type": code(() => "#a651f0"),
		"color-text-code-variable": of("ink"),

		// The logo's three blocks are signals too. One value for both modes: Roam's canvases read these as text
		"color-logo-symbol-1": HUES[0],
		"color-logo-symbol-2": HUES[1],
		"color-logo-symbol-3": HUES[3],
		"color-logo-symbol-4": HUES[4],

		// Room between paragraphs, for a smaller text than Roam's
		"dimension-space-flow-x-small": flow(0.375),
		"dimension-space-flow-small": flow(0.75),
		"dimension-space-flow-medium": flow(1),
		"dimension-space-flow-large": flow(1.5),

		// Shape
		"dimension-radius-small": rem(recipe.shape.radius * 0.73),
		"dimension-radius-medium": rem(recipe.shape.radius),
		"dimension-radius-large": rem(recipe.shape.radius * 1.27),
		"dimension-border-width-small": `${recipe.shape.line}px`,
		"dimension-size-icon": "1rem",
		"dimension-blur-backdrop": "0px",
		"shadow-popup": stand.pop,
		"shadow-sticky": stand.rest,
	};

	// Hovers of things without a fill
	for (const kind of ["ghost", "ghost-neutral", "ghost-information"]) {
		out[`color-background-fill-${kind}-hover`] = ink(0.05, 0.07);
		out[`color-background-fill-${kind}-active`] = ink(0.085, 0.11);
	}
	// Good, careful, wrong, and plain news: a pale wash, a full fill, words and a line of each
	const moods = [
		["positive", "good"],
		["warning", "warn"],
		["negative", "bad"],
		["information", "link"],
	] as const;
	for (const [name, key] of moods) {
		const wash = (light: number, dark: number) =>
			css(pair((p, mode) => alpha(p[key], mode === "light" ? light : dark)));
		out[`color-background-fill-secondary-${name}`] = wash(WASH.light, WASH.dark);
		out[`color-background-fill-secondary-${name}-hover`] = wash(0.1, 0.145);
		out[`color-background-fill-secondary-${name}-active`] = wash(MARKED.light, MARKED.dark);
		out[`color-background-fill-primary-${name}`] = of(key);
		out[`color-background-fill-primary-${name}-hover`] = css(pair((p) => mix(p[key], p.ground, 0.12)));
		out[`color-background-fill-primary-${name}-active`] = css(pair((p) => mix(p[key], p.ground, 0.2)));
		out[`color-text-on-secondary-fill-${name}`] = css(
			pair((p, mode) => readable(p[key], [mix(p.ground, p[key], twice(mode))])),
		);
		if (name === "information") continue;
		out[`color-background-fill-ghost-${name}-hover`] = wash(0.07, 0.12);
		out[`color-background-fill-ghost-${name}-active`] = wash(0.12, 0.18);
		out[`color-text-${name}`] = of(key);
		out[`color-border-${name}`] = of(key);
		out[`color-focus-ring-${name}`] = of(key);
	}
	out["color-focus-halo-negative"] = tint("bad", 0.3, 0.42);
	// People and charts share the signs' colours
	for (let n = 1; n <= 6; n++) {
		const hue = HUES[n - 1] as string;
		out[`color-text-message-sender-${n}`] = css(pair((p) => readable(hue, [p.ground], 4.5)));
	}
	for (let n = 1; n <= 10; n++) {
		const hue = HUES[(n - 1) % HUES.length] as string;
		out[`color-background-fill-data-viz-${n * 100}`] = n > HUES.length ? css(pair((p) => mix(hue, p.ground, 0.4))) : hue;
	}
	return { ...out, ...type(recipe) };
}

/** Roam's type styles in the recipe's one size: rank comes from weight and strength of ink, never from a jump. */
function type(recipe: Recipe): Record<string, string> {
	const { size, reading, weight, strong, tracking, titleSize, titleWeight, sans, mono } = recipe.type;
	const out: Record<string, string> = {
		"font-family-ui": stack(sans),
		"font-family-prose": stack(sans),
		"font-family-code": stack(mono, "mono"),
		"font-weight-emphasis": `${strong}`,
		"font-weight-ui-emphasis": `${strong}`,
		"font-weight-ui-selected": `${weight}`,
	};
	const say = (name: string, px: number, line: number, w: number) => {
		out[`typography-${name}-font-size`] = rem(px);
		out[`typography-${name}-line-height`] = `${round(line / px)}`;
		out[`typography-${name}-font-weight`] = `${w}`;
		out[`typography-${name}-letter-spacing`] = `${tracking}em`;
	};
	say("ui-primary", size, 20, weight);
	say("ui-secondary", size, 20, weight);
	say("ui-tertiary", size - 1, 16, weight);
	say("ui-label", size, 20, strong);
	say("ui-lead", reading + 1, 22, weight);
	say("ui-search-dialog-input", reading + 1, 22, weight);
	say("prose-primary", reading, reading * 1.6, weight);
	say("prose-secondary", size, 20, weight);
	say("code-primary", size, 20, weight);
	say("code-secondary", size - 1, 18, weight);
	const steps = [titleSize, titleSize - 4, titleSize - 6, titleSize - 8, reading + 1, reading];
	steps.forEach((px, index) => {
		say(`heading-app-${index + 1}`, px, Math.round(px * 1.35), titleWeight);
		say(`heading-marketing-${index + 1}`, px, Math.round(px * 1.35), titleWeight);
	});
	say("heading-marketing-display", titleSize + 8, titleSize + 16, titleWeight);
	return out;
}

/** How far things stand off the page in this recipe. */
export function standing(recipe: Recipe): Heights {
	const { ink, tint } = colors(recipe);
	return heights(recipe.shape.depth, ink, (light, dark) => tint("accent", light, dark));
}
