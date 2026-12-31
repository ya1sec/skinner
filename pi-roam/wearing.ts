// Putting a skin on the page and taking it off: two constructed stylesheets of the page's own and one mark on `<html>`.

import { extraCSS } from "./engine/extra.ts";
import type { Mode, Recipe } from "./engine/recipe.js";
import { facesCSS, type FontFile, lookCSS } from "./engine/skin.ts";
import inter from "./fonts/inter.woff2?url";
import { holdMode } from "./hold.ts";
import { global, MARK, remembered, REMEMBERED_MODE, type Sheet, SHEETS } from "./remembered.ts";

const kept = globalThis as unknown as Record<symbol, { readonly sheet: CSSStyleSheet; css: string } | undefined>;

/** Sets a sheet's rules; one that says so already is left alone, so its fonts are not drawn again. */
function set(name: Sheet, css: string): void {
	const key = Symbol.for(global(name));
	const held = kept[key] ?? { sheet: new CSSStyleSheet(), css: "" };
	if (held.css !== css) {
		held.sheet.replaceSync(css);
		held.css = css;
	}
	kept[key] = held;
	if (!document.adoptedStyleSheets.includes(held.sheet))
		document.adoptedStyleSheets = [...document.adoptedStyleSheets, held.sheet];
}

/** The page as `recipe` makes it, with the fonts of `also` ready beside it. */
export function wear(recipe: Recipe, files: readonly FontFile[], also: readonly Recipe[] = []): void {
	const faces = [recipe, ...also].map((one) => facesCSS(one, { inter }));
	set("faces", `${[...new Set(faces)].join("")}${facesCSS({ ...recipe, type: NO_FONTS }, { inter, files })}`);
	set("look", lookCSS(recipe, extraCSS(recipe.css).css));
	document.documentElement.setAttribute(MARK, "");
}

const NO_FONTS = { sans: "system", mono: "system-mono" } as Recipe["type"];

/** The page as Roam makes it; `also` is on the bench and needs its fonts for its specimen. */
export function takeOff(files: readonly FontFile[] = [], also: readonly Recipe[] = []): void {
	document.documentElement.removeAttribute(MARK);
	set("look", "");
	const faces = [...new Set(also.map((one) => facesCSS(one, { inter })))].join("");
	set("faces", also.length === 0 ? "" : `${faces}${facesCSS({ type: NO_FONTS } as Recipe, { inter, files })}`);
}

/** Leaves nothing behind: the plugin is off. */
export function leave(): void {
	holdMode(undefined);
	document.documentElement.removeAttribute(MARK);
	for (const name of SHEETS) {
		const key = Symbol.for(global(name));
		const held = kept[key];
		if (held !== undefined)
			document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== held.sheet);
		kept[key] = undefined;
	}
}

/** Keeps what the page wears for the next page's first frame, `only` the mode it has when it has one; or forgets it. */
export function remember(on: boolean, only?: Mode): void {
	try {
		if (on && only !== undefined) localStorage.setItem(REMEMBERED_MODE, only);
		else localStorage.removeItem(REMEMBERED_MODE);
		for (const name of SHEETS) {
			const css = on ? (kept[Symbol.for(global(name))]?.css ?? "") : "";
			if (css === "") localStorage.removeItem(remembered(name));
			else localStorage.setItem(remembered(name), css);
		}
	} catch {
		// No room or no storage: the next page draws Roam's own look until the preference answers.
		try {
			for (const name of SHEETS) localStorage.removeItem(remembered(name));
			localStorage.removeItem(REMEMBERED_MODE);
		} catch {
			// Nothing kept, nothing to forget.
		}
	}
}
