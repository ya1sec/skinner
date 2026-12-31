// The fonts a skin brings, on the page. This Pi fetches them once (`MySkins.font`) and keeps them; the page asks for a
// family the first time something wears it and takes only the weights the recipe uses.

import { useAction, useHeld } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { type Face, MySkins } from "./contract.ts";
import type { Recipe } from "./engine/recipe.js";
import { type FontFile, fontsOf } from "./engine/skin.ts";

/** A family's files; `asked` while they are on their way, or why they are not here. */
type Family = { readonly faces: readonly Face[] } | { readonly trouble: string } | "asked";

const families = new Map<string, Family>();
const ears = new Set<() => void>();
let changes = 0;
const tell = (name: string, family: Family) => {
	families.set(name, family);
	changes++;
	for (const ear of ears) ear();
};
const listen = (ear: () => void) => {
	ears.add(ear);
	return () => ears.delete(ear);
};

/** The weights of a family the recipe sets words in. */
function weightsOf({ type }: Recipe, family: string): number[] {
	const wanted: number[] = [];
	if (type.sans === family) wanted.push(type.weight, type.strong);
	if ((type.title ?? type.sans) === family) wanted.push(type.titleWeight);
	if (type.mono === family) wanted.push(type.weight, type.strong);
	return wanted;
}

/** The files of `faces` nearest to the weights `wanted`. */
function pick(family: string, faces: readonly Face[], wanted: readonly number[]): FontFile[] {
	const has = [...new Set(faces.map(({ weight }) => weight))];
	const far = (weight: string, want: number) => {
		const [low = 400, high = low] = weight.split(" ").map(Number);
		return want < low ? low - want : want > high ? want - high : 0;
	};
	const taken = new Set(wanted.map((want) => [...has].sort((a, b) => far(a, want) - far(b, want))[0]));
	return faces.filter(({ weight }) => taken.has(weight)).map(({ weight, range, data }) => ({ family, weight, range, data }));
}

/** The font files of `recipes` that are here, asking for the others; `trouble` says which could not be had. */
export function useFaces(recipes: readonly (Recipe | undefined)[]): {
	readonly files: readonly FontFile[];
	readonly trouble: readonly string[];
} {
	const now = useSyncExternalStore(listen, () => changes);
	const names = [...new Set(recipes.flatMap((recipe) => (recipe === undefined ? [] : fontsOf(recipe))))].sort();
	const missing = names.filter((name) => !families.has(name)).join("\n");
	const mine = useHeld(MySkins, missing === "" ? undefined : {}, []);
	const plain = mine.kind === "ready" ? mine.held.plain : undefined;
	const action = useAction(plain);
	useEffect(() => {
		if (plain === undefined || missing === "") return;
		for (const family of missing.split("\n")) {
			if (families.has(family)) continue;
			tell(family, "asked");
			void action.overlap((ctx) => plain.font({ family }, ctx)).then((answer) => {
				if (answer.kind === "done") tell(family, { faces: answer.value });
				else tell(family, { trouble: answer.error });
			});
		}
	}, [plain, missing, action]);
	const wanted = recipes
		.flatMap((recipe) => (recipe === undefined ? [] : fontsOf(recipe).map((name) => `${name}\t${weightsOf(recipe, name)}`)))
		.join("\n");
	return useMemo(() => {
		void now;
		const files: FontFile[] = [];
		const trouble: string[] = [];
		const weights = new Map<string, number[]>();
		for (const line of wanted === "" ? [] : wanted.split("\n")) {
			const [name = "", list = ""] = line.split("\t");
			weights.set(name, [...(weights.get(name) ?? []), ...list.split(",").map(Number)]);
		}
		for (const [name, list] of weights) {
			const family = families.get(name);
			if (family === undefined || family === "asked") continue;
			if ("trouble" in family) trouble.push(family.trouble);
			else files.push(...pick(name, family.faces, list));
		}
		return { files, trouble };
	}, [wanted, now]);
}
