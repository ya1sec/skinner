// A skin for one mode only: `colors.only` in a recipe. The recipe's format is shared with Skinner for Hermes, and
// `recipe.js` is that repo's file, so this field is read here, around it: everything asks these, not `recipe.js`.
//
// The other mode's colours stay in the recipe, given or worked out, but nothing draws them. So an app that does not
// know the field still has both, and a skin made for both again has its colours back.

import * as file from "./recipe.js";
import type { Mode, Palette, Recipe } from "./recipe.js";

const isMode = (value: unknown): value is Mode => value === "light" || value === "dark";

/** Any JSON as a complete recipe, and what was put right in it. Throws when there is nothing to build from. */
export function normalize(input: unknown): { readonly recipe: Recipe; readonly notes: readonly string[] } {
	const given: unknown = typeof input === "string" ? JSON.parse(input) : input;
	const { recipe, notes } = file.normalize(given);
	const only = (given as { readonly colors?: { readonly only?: unknown } }).colors?.only;
	if (only === undefined || only === null) return { recipe, notes };
	if (!isMode(only)) return { recipe, notes: [...notes, "colors.only must be light or dark, or left out for both"] };
	const unseen = `colors.${only === "dark" ? "light" : "dark"}`;
	return {
		recipe: { ...recipe, colors: { ...recipe.colors, only } },
		notes: notes.filter((note) => !note.startsWith(`${unseen}.`) && !note.startsWith(`${unseen} `)),
	};
}

/** The mode a skin is drawn in while the page is in `mode`. */
export const drawn = (recipe: Recipe, mode: Mode): Mode => recipe.colors.only ?? mode;

/** Every colour of a recipe while the page is in `mode`. */
export const palette = (recipe: Recipe, mode: Mode): Palette => file.palette(recipe, drawn(recipe, mode));

/** What a person needs to be able to read, measured, in the modes the skin has. */
export const audit = (recipe: Recipe): ReturnType<typeof file.audit> =>
	file.audit(recipe).filter(({ mode }) => mode === drawn(recipe, mode));

/** What misses its contrast, in words. */
export function hardToRead(recipe: Recipe): readonly string[] {
	const { only } = recipe.colors;
	return only === undefined
		? file.hardToRead(recipe)
		: file.hardToRead(recipe).filter((words) => words.includes(`, ${only}, `));
}
