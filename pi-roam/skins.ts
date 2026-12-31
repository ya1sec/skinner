// The skins in the box. A skin is a recipe: a JSON file in the format Skinner for Hermes reads.

import { normalize } from "./engine/modes.ts";
import type { Recipe } from "./engine/recipe.js";
import semaphore from "./skins/semaphore.json" with { type: "json" };

/** Every skin in the box by its name there, in the order they are offered. */
export const SKINS: Readonly<Record<string, Recipe>> = { semaphore: normalize(semaphore).recipe };

/** Roam as it comes. */
export const OFF = "off";

/** The skin of the box named `name`; none for `off` and for a person's own. */
export function boxed(name: string): Recipe | undefined {
	return Object.hasOwn(SKINS, name) ? SKINS[name] : undefined;
}
