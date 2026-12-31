// How things stand off the page: six ways to cast a shadow, and what a button is made of in each. `light-dark()` holds
// colours only, so light and dark share a geometry.

import type { Recipe } from "./recipe.js";

/** The ink, black, white or the accent at a strength in light and in dark. */
export type Shade = (light: number, dark: number) => string;

const black: Shade = (light, dark) => `light-dark(rgb(24 24 27 / ${light}), rgb(0 0 0 / ${dark}))`;
const white: Shade = (light, dark) => `light-dark(rgb(255 255 255 / ${light}), rgb(255 255 255 / ${dark}))`;
/** No shadow. Never `none`: inside a list of shadows that drops the whole declaration. */
const FLAT = "0 0 transparent";

/** Three heights: what lies on the page, a menu over it, a dialog over everything. */
export type Heights = { readonly rest: string; readonly pop: string; readonly high: string };

export function heights(depth: Recipe["shape"]["depth"], ink: Shade, accent: Shade): Heights {
	switch (depth) {
		case "none":
			return { rest: FLAT, pop: FLAT, high: FLAT };
		case "hard":
			return {
				rest: `3px 3px 0 ${ink(0.9, 0.25)}`,
				pop: `5px 5px 0 ${ink(1, 0.3)}`,
				high: `8px 8px 0 ${ink(1, 0.25)}`,
			};
		case "glow":
			return {
				rest: `0 0 22px -8px ${accent(0.35, 0.35)}`,
				pop: `0 0 32px -6px ${accent(0.4, 0.4)}`,
				high: `0 0 60px -10px ${accent(0.4, 0.4)}`,
			};
		case "raised":
			return {
				rest: `inset 0 1px 0 ${white(0.6, 0.08)}, 0 1px 0 ${black(0.16, 0.5)}, 0 2px 6px ${black(0.08, 0.3)}`,
				pop: `inset 0 1px 0 ${white(0.7, 0.1)}, 0 2px 0 ${black(0.22, 0.6)}, 0 12px 28px -6px ${black(0.25, 0.6)}`,
				high: `inset 0 1px 0 ${white(0.7, 0.1)}, 0 18px 44px -8px ${black(0.3, 0.65)}`,
			};
		case "soft":
			return {
				rest: `0 2px 8px -1px ${black(0.05, 0)}, 0 1px 2px ${black(0.03, 0.4)}`,
				pop: `0 10px 20px -3px ${black(0.1, 0.6)}, 0 4px 6px -4px ${black(0.1, 0.4)}`,
				high: `0 20px 32px -5px ${black(0.12, 0.6)}, 0 8px 12px -6px ${black(0.1, 0.4)}`,
			};
		case "paper":
			return {
				rest: `0 1px 1px -1px ${black(0.1, 0)}, 0 1px 2px ${black(0.05, 0.4)}`,
				pop: `0 8px 24px -6px ${black(0.12, 0.55)}, 0 2px 6px -2px ${black(0.08, 0.4)}`,
				high: `0 24px 48px -12px ${black(0.18, 0.6)}, 0 4px 12px -4px ${black(0.08, 0.4)}`,
			};
	}
}

/** What a button, a chip and the lit half of a switch are made of. */
export type Control = {
	readonly fill: string;
	readonly hover: string;
	readonly press: string;
	/** The edge and shadow it wears. */
	readonly edge: string;
	/** The lit half of a switch, and what is written on it. */
	readonly on: { readonly fill: string; readonly words?: string };
};

export function control(recipe: Recipe): Control {
	const { controls, depth, line } = recipe.shape;
	if (controls === "outlined")
		return {
			fill: "transparent",
			hover: "var(--sk-soft)",
			press: "var(--sk-press)",
			edge: `inset 0 0 0 max(1px, ${line}px) var(--sk-edge)`,
			on: { fill: "var(--sk-ink)", words: "var(--sk-ground)" },
		};
	const sheet = {
		fill: "var(--sk-lift)",
		hover: "linear-gradient(var(--sk-hover), var(--sk-hover)), var(--sk-lift)",
		press: "linear-gradient(var(--sk-soft), var(--sk-soft)), var(--sk-lift)",
		on: { fill: "var(--sk-lit)" },
	};
	if (depth === "paper") return { ...sheet, edge: "var(--sk-paper)" };
	if (depth === "raised") return { ...sheet, edge: "var(--sk-rest)" };
	// Printed, a small thing throws a small shadow
	if (depth === "hard") return { ...sheet, edge: `0 0 0 ${line}px var(--sk-edge), 2px 2px 0 var(--sk-print)` };
	return {
		fill: "var(--semantic-color-background-fill-secondary)",
		hover: "var(--semantic-color-background-fill-secondary-hover)",
		press: "var(--semantic-color-background-fill-secondary-active)",
		edge: FLAT,
		on: { fill: "var(--sk-lit)" },
	};
}
