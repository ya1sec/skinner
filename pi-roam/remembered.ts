// The skin's stylesheets as this browser last wore them, so a page draws them before its first paint. Roam's own light
// and dark choice reaches the first frame the same way. They hold CSS the skin made, nothing of the person's.
//
// Two sheets: the fonts, and everything else. A font set again is drawn again, so a change of colour, which comes many
// times a second while a slider moves, must not touch it.

import { skinnerPlugin } from "./plugin.ts";

/** The two sheets, in the order they stand on the page. */
export const SHEETS = ["faces", "look"] as const;
export type Sheet = (typeof SHEETS)[number];

/** Where a sheet is kept: `localStorage` is shared by every plugin, so the key is the plugin's own name. */
export const remembered = (sheet: Sheet): string => skinnerPlugin.id(`remembered-${sheet}`);

/** The page's global that holds a sheet, so the head script's is the one the hold goes on with. */
export const global = (sheet: Sheet): string => skinnerPlugin.id(`sheet-${sheet}`);

/** Where the one mode of a skin that has no other is kept, and the page's global for what holds the page in it. */
export const REMEMBERED_MODE = skinnerPlugin.id("remembered-mode");
export const HELD = skinnerPlugin.id("held-mode");

/**
 * What `holdMode` starts, as script text for where no module runs: the page's head, and a skin saved as a plugin. A
 * page has one of these at a time, under one name, whoever started it.
 */
export const HOLD = `(mode) => {
	const root = document.documentElement;
	const name = "data-color-scheme";
	let since = 0;
	let times = 0;
	const hold = { mode, wanted: root.getAttribute(name), observer: new MutationObserver(() => {
		hold.wanted = root.getAttribute(name);
		if (Date.now() - since > 1000) { since = Date.now(); times = 0; }
		if (++times > 20) return hold.observer.disconnect();
		root.setAttribute(name, mode);
		hold.observer.takeRecords();
		if (hold.bar) document.head.prepend(hold.bar);
	}) };
	root.setAttribute(name, mode);
	hold.observer.observe(root, { attributes: true, attributeFilter: [name] });
	return globalThis[Symbol.for(${JSON.stringify(HELD)})] = hold;
}`;

/** Marks `<html>` while a skin is on. */
export const MARK = "data-skinner";

/** Runs in every page's head, before the first paint: a classic script, so everything stays inside it. */
export const HEAD_SCRIPT = `(() => {
	try {
		const kept = ${JSON.stringify(SHEETS.map((sheet) => [remembered(sheet), global(sheet)]))};
		if (!localStorage.getItem(${JSON.stringify(remembered("look"))})) return;
		for (const [key, name] of kept) {
			const css = localStorage.getItem(key) || "";
			const sheet = new CSSStyleSheet();
			sheet.replaceSync(css);
			document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
			window[Symbol.for(name)] = { sheet, css };
		}
		document.documentElement.setAttribute(${JSON.stringify(MARK)}, "");
		const mode = localStorage.getItem(${JSON.stringify(REMEMBERED_MODE)});
		if (mode === "light" || mode === "dark") (${HOLD})(mode);
	} catch {}
})();`;
