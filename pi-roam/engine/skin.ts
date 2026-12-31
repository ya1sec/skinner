// A recipe in, one stylesheet out. The whole skin sits under a selector of the root that is heavier than Roam's own
// token rules (`:root[data-color-scheme="dark"]`), so it needs no `!important` and leaves without a trace.

import { normalize } from "./modes.ts";
import { KEYFRAMES, parts } from "./parts.ts";
import type { Recipe } from "./recipe.js";
import { tokens } from "./tokens.ts";

/** One file of a font a skin brings: from Bunny's library through this Pi, as woff2 in base64. */
export type FontFile = {
	readonly family: string;
	readonly weight: string;
	readonly range: string;
	readonly data: string;
};

/** Where the page finds the fonts a skin brings: Inter is in the box, any other comes as its files. */
export type Fonts = { readonly inter: string; readonly files?: readonly FontFile[] };

/** The fonts of a recipe that neither the box nor the computer has, by name. */
export function fontsOf({ type }: Recipe): string[] {
	return [...new Set([type.sans, type.title, type.mono])].filter(
		(name): name is string => name !== undefined && name !== "Inter" && !/^system(-|$)/.test(name),
	);
}

/** The fonts of a recipe, as rules of their own: a page that sets them again draws them again. */
export function facesCSS({ type }: Recipe, fonts: Fonts): string {
	const inter = [type.sans, type.title, type.mono].includes("Inter")
		? `@font-face { font-family: Inter; font-style: normal; font-weight: 100 900; font-display: swap; src: url("${fonts.inter}") format("woff2"); }\n`
		: "";
	const files = (fonts.files ?? [])
		.map(
			({ family, weight, range, data }) =>
				`@font-face { font-family: "${family}"; font-style: normal; font-weight: ${weight}; font-display: swap; src: url("data:font/woff2;base64,${data}") format("woff2");${range === "" ? "" : ` unicode-range: ${range};`} }\n`,
		)
		.join("");
	return `${inter}${files}`;
}

/**
 * Everything of a recipe but its font files. `extra` is what `extraCSS` made of the recipe's own rules; they are never
 * taken from the recipe here. A skin for one mode says so to the browser too, so every `light-dark()` is that mode's.
 */
export function lookCSS(recipe: Recipe, extra = ""): string {
	const said = Object.entries(tokens(recipe))
		.map(([name, value]) => `--semantic-${name}: ${value};`)
		.join("\n");
	const only = recipe.colors.only === undefined ? "" : `color-scheme: ${recipe.colors.only};\n`;
	return `${KEYFRAMES}\n:root:root:root {\n${only}${said}\n}\n@media not (forced-colors: active) {\n:root:root {${parts(recipe)}\n}\n${extra}}\n`;
}

/** The whole stylesheet of a recipe (any JSON: what is missing or out of range is worked out). */
export function skinCSS(input: unknown, fonts: Fonts, extra = ""): string {
	const { recipe } = normalize(input);
	return `${facesCSS(recipe, fonts)}${lookCSS(recipe, extra)}`;
}
