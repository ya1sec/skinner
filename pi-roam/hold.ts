// Light or dark as a skin for one mode needs it, or as the panel shows it, over the person's own theme. Roam draws
// what no skin reaches by `data-color-scheme` on `<html>`, and says it again whenever the person's theme does, so it is
// held there: each time somebody else writes it, that is noted, and the held one goes back before the next paint.
// Letting go puts back what was noted last.

import type { Mode } from "./engine/recipe.js";
import { HELD } from "./remembered.ts";

const SCHEME = "data-color-scheme";

/** What holds the page in a mode; the head script and a skin saved as a plugin make the same (`HOLD`), the latter with its name on it. */
type Hold = { readonly mode: Mode; wanted: string | null; readonly observer: MutationObserver; bar?: HTMLMetaElement; readonly by?: string };

const kept = globalThis as unknown as Record<symbol, Hold | undefined>;
const key = Symbol.for(HELD);

function say(root: Element, mode: string | null): void {
	if (mode === null) root.removeAttribute(SCHEME);
	else root.setAttribute(SCHEME, mode);
}

/** The browser's own bar in `color`, ahead of Roam's: the browser takes the first tag that applies. */
function paint(hold: Hold, color: string | undefined): void {
	if (color === undefined) {
		hold.bar?.remove();
		delete hold.bar;
		return;
	}
	hold.bar ??= Object.assign(document.createElement("meta"), { name: "theme-color" });
	hold.bar.content = color;
	document.head.prepend(hold.bar);
}

/** Holds the page in `mode`, and the browser's bar in `color` if there is one; `undefined` lets go. */
export function holdMode(mode: Mode | undefined, color?: string): void {
	const root = document.documentElement;
	const before = kept[key];
	// A skin saved as a plugin holds it: that is not ours to let go
	if (mode === undefined && before?.by !== undefined) return;
	if (before !== undefined && before.observer.takeRecords().length > 0) before.wanted = root.getAttribute(SCHEME);
	if (before !== undefined && before.mode === mode) {
		say(root, mode);
		before.observer.takeRecords();
		paint(before, color);
		return;
	}
	before?.observer.disconnect();
	if (before !== undefined) paint(before, undefined);
	const wanted = before === undefined ? root.getAttribute(SCHEME) : before.wanted;
	kept[key] = undefined;
	if (mode === undefined) {
		if (before !== undefined) say(root, wanted);
		return;
	}
	let since = 0;
	let times = 0;
	const hold: Hold = {
		mode,
		wanted,
		observer: new MutationObserver(() => {
			hold.wanted = root.getAttribute(SCHEME);
			// Another plugin that holds the page in the other mode would answer for ever; it may have it
			if (Date.now() - since > 1_000) {
				since = Date.now();
				times = 0;
			}
			if (++times > 20) return hold.observer.disconnect();
			say(root, mode);
			hold.observer.takeRecords();
			if (hold.bar !== undefined) document.head.prepend(hold.bar);
		}),
	};
	say(root, mode);
	hold.observer.observe(root, { attributes: true, attributeFilter: [SCHEME] });
	kept[key] = hold;
	paint(hold, color);
}
