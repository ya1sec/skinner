import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { outrank } from "../engine/extra.ts";
import { audit, hardToRead, normalize, palette } from "../engine/modes.ts";
import { contrast } from "../engine/recipe.js";
import { skinCSS } from "../engine/skin.ts";
import { tokens } from "../engine/tokens.ts";
import { holdMode } from "../hold.ts";
import { global, HEAD_SCRIPT, HELD, HOLD, MARK, remembered, REMEMBERED_MODE } from "../remembered.ts";
import { boxed, OFF, SKINS } from "../skins.ts";

const MODES = ["light", "dark"] as const;
/** One mode's half of a `light-dark()` value. */
const half = (value: string, mode: (typeof MODES)[number]): string => {
	const pair = /^light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)$/.exec(value);
	return pair === null ? value : (pair[mode === "light" ? 1 : 2] as string);
};

for (const [id, skin] of Object.entries(SKINS)) {
	const { recipe, notes } = normalize(skin);
	test(`${id}: nothing in it had to be put right`, () => assert.deepEqual(notes, []));

	test(`${id}: every pair the recipe sets can be read`, () => {
		for (const { what, mode, ratio, want } of audit(recipe))
			assert.ok(ratio >= want, `${what}, ${mode}: ${ratio}, wants ${want}`);
	});

	test(`${id}: quiet words and code keep 4.5:1 on everything they are set on`, () => {
		const said = tokens(recipe);
		for (const mode of MODES) {
			const p = palette(recipe, mode);
			const quiet = half(said["color-text-secondary"] as string, mode);
			for (const ground of [p.ground, p.panel, p.lift])
				assert.ok(contrast(quiet, ground) >= 4.5, `quiet on ${ground}, ${mode}: ${contrast(quiet, ground)}`);
			for (const kind of ["keyword", "string", "number", "type"]) {
				const color = half(said[`color-text-code-${kind}`] as string, mode);
				assert.ok(contrast(color, p.inset) >= 4.5, `${kind}, ${mode}`);
			}
		}
	});

	test(`${id}: the stylesheet is whole and asks nothing of the network but its own font`, () => {
		const css = skinCSS(recipe, { inter: "/own/inter.woff2" });
		assert.doesNotMatch(css, /undefined|NaN|\[object/);
		assert.equal(css.split("{").length, css.split("}").length);
		const asked = [...css.matchAll(/url\(\s*["']?([^"')]+)/g)].map((m) => m[1] as string);
		assert.deepEqual(
			asked.filter((url) => !url.startsWith("data:")),
			["/own/inter.woff2"],
		);
		assert.doesNotMatch(css, /@import/);
	});
}

test("a recipe with nonsense in it still makes a skin, and none of it gets into the stylesheet", () => {
	const css = skinCSS(
		{
			colors: { light: { ground: "#fff", ink: "#111", panel: "red; } body { display: none" } },
			type: { sans: 'x"; } * { color: red', size: 900 },
			shape: { depth: "url(https://example.com/x)" },
		},
		{ inter: "/own/inter.woff2" },
	);
	for (const bad of ["undefined", "NaN", "example.com", "body {", "color: red"])
		assert.ok(!new RegExp(`\\b${bad.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}`).test(css), `${bad} is in the stylesheet`);
	assert.throws(() => skinCSS({}, { inter: "" }), /needs colors/);
});

test("a bubble filled with ink leaves the quiet words elsewhere quiet", () => {
	const { recipe } = normalize({
		colors: { light: { ground: "#ffffff", ink: "#111111", mine: "#111111", onMine: "#ffffff" } },
	});
	const quiet = half(tokens(recipe)["color-text-secondary"] as string, "light");
	assert.ok(contrast(quiet, "#ffffff") >= 4.5);
	assert.ok(contrast(quiet, "#ffffff") < 9, `${quiet} is as loud as the ink`);
});

test("off names no skin, and neither does anything an address could carry", () => {
	for (const name of [OFF, "constructor", "__proto__", "toString"]) assert.equal(boxed(name), undefined);
	assert.ok(boxed("semaphore"));
});

test("the head script puts on what was kept, and does nothing without it", () => {
	const run = (kept: string | null) => {
		const made: { css?: string }[] = [];
		const marks: string[] = [];
		const window: Record<symbol, unknown> = {};
		const document = {
			adoptedStyleSheets: [] as unknown[],
			documentElement: { setAttribute: (name: string) => marks.push(name) },
		};
		class CSSStyleSheet {
			css?: string;
			replaceSync(css: string) {
				this.css = css;
				made.push(this);
			}
		}
		const localStorage = { getItem: (key: string) => (key === remembered("look") ? kept : null) };
		new Function("window", "document", "localStorage", "CSSStyleSheet", HEAD_SCRIPT)(
			window,
			document,
			localStorage,
			CSSStyleSheet,
		);
		return { made, marks, window, document };
	};
	const worn = run(":root{}");
	assert.deepEqual(worn.made.map(({ css }) => css), ["", ":root{}"]);
	assert.deepEqual(worn.marks, [MARK]);
	const kept = worn.window[Symbol.for(global("look"))] as { sheet: unknown; css: string };
	assert.equal(kept.sheet, worn.document.adoptedStyleSheets[1]);
	assert.equal(kept.css, ":root{}");
	const bare = run(null);
	assert.deepEqual([bare.made.length, bare.marks.length, bare.document.adoptedStyleSheets.length], [0, 0, 0]);
});

const NIGHT = { ground: "#020204", ink: "#f3f6fa", accent: "#38dcff" };

test("a skin for the dark alone is dark in both modes, and nothing is said about the light it has not got", () => {
	const { recipe, notes } = normalize({ colors: { only: "dark", dark: NIGHT } });
	assert.deepEqual(notes, []);
	assert.equal(recipe.colors.only, "dark");
	assert.deepEqual(palette(recipe, "light"), palette(recipe, "dark"));
	assert.equal(palette(recipe, "light").ground, NIGHT.ground);
	assert.deepEqual([...new Set(audit(recipe).map(({ mode }) => mode))], ["dark"]);
	const css = skinCSS(recipe, { inter: "" });
	assert.match(css, /:root:root:root \{\ncolor-scheme: dark;/);
	assert.equal(tokens(recipe)["color-background-canvas"], NIGHT.ground);
	assert.deepEqual(normalize(recipe), { recipe, notes: [] }, "it stays that way when it is read again");
});

test("a skin for the light alone is the same the other way round", () => {
	const { recipe } = normalize({ colors: { only: "light", light: { ground: "#ffffff", ink: "#111111", accent: "#0a58ca" } } });
	assert.equal(palette(recipe, "dark").ground, "#ffffff");
	assert.match(skinCSS(recipe, { inter: "" }), /color-scheme: light;/);
});

test("only what can be seen is hard to read", () => {
	const both = normalize({
		colors: { light: { ground: "#ffffff", ink: "#111111", panel: "#999999" }, dark: { ...NIGHT, panel: "#5a5a5a" } },
	}).recipe;
	const modes = (words: readonly string[]) => [...new Set(words.map((one) => one.split(", ")[1]))];
	assert.deepEqual(modes(hardToRead(both)), ["light", "dark"]);
	const { recipe } = normalize({ ...both, colors: { ...both.colors, only: "dark" } });
	assert.deepEqual(modes(hardToRead(recipe)), ["dark"]);
	const again = normalize({ ...recipe, colors: { ...recipe.colors, only: undefined } }).recipe;
	assert.deepEqual(again.colors.light, both.colors.light, "the light half comes back as it was");
});

test("a mode that is neither is left out and said so; a skin for both says nothing to the browser", () => {
	const { recipe, notes } = normalize({ colors: { only: "dim", dark: NIGHT } });
	assert.equal(recipe.colors.only, undefined);
	assert.ok(notes.some((note) => note.startsWith("colors.only")));
	assert.doesNotMatch(skinCSS(recipe, { inter: "" }), /[^-]color-scheme:/);
});

test("every file asks modes.ts, never recipe.js, for what a skin's one mode changes", () => {
	const root = new URL("../", import.meta.url);
	for (const folder of ["", "engine/", "panel/"])
		for (const name of readdirSync(new URL(folder, root)).filter((file) => /\.tsx?$/.test(file) && file !== "modes.ts")) {
			const text = readFileSync(new URL(folder + name, root), "utf8");
			for (const [, names = ""] of text.matchAll(/import \{([^}]*)\} from "[^"]*recipe\.js"/g))
				assert.doesNotMatch(names, /\b(normalize|palette|audit|hardToRead)\b/, `${folder}${name}`);
		}
});

test("a recipe's own rules get the weight to win, whatever their selector looks like", () => {
	const H = ":scope:not(#_)";
	assert.equal(outrank(".a .b"), `${H} .a .b`);
	assert.equal(outrank(".a, .b::before"), `${H} .a, ${H} .b::before`);
	assert.equal(outrank(':is(.a, .b) [title="x, :scope & y"]'), `${H} :is(.a, .b) [title="x, :scope & y"]`);
	assert.equal(outrank(":root :scope > .a"), `:root ${H} > .a`);
	assert.equal(outrank("& > .a, :is(:scope, .b) &"), `&:not(#_) > .a, :is(${H}, .b) &`);
	assert.equal(outrank(".a\\, b"), `${H} .a\\, b`);
});

/** Enough of a page to hold a mode on: one attribute, and observers that answer after the script, as a browser's do. */
function fakePage(theme: string | null) {
	let said = theme;
	const watching = new Set<{ due: number; answer: () => void }>();
	class MutationObserver {
		me: { due: number; answer: () => void };
		constructor(answer: () => void) {
			this.me = { due: 0, answer };
		}
		observe() {
			watching.add(this.me);
		}
		disconnect() {
			watching.delete(this.me);
			this.me.due = 0;
		}
		takeRecords() {
			const records = Array.from({ length: this.me.due });
			this.me.due = 0;
			return records;
		}
	}
	const changed = () => {
		for (const one of watching)
			if (one.due++ === 0)
				queueMicrotask(() => {
					if (one.due === 0) return;
					one.due = 0;
					one.answer();
				});
	};
	const documentElement = {
		getAttribute: () => said,
		setAttribute: (name: string, value: string) => {
			if (name !== "data-color-scheme") return;
			said = value;
			changed();
		},
		removeAttribute: () => {
			if (said === null) return;
			said = null;
			changed();
		},
	};
	return { document: { documentElement, adoptedStyleSheets: [] as unknown[] }, MutationObserver, now: () => said, watching };
}

const settle = () => new Promise((done) => setTimeout(done, 0));

for (const by of ["the page", "the head script"] as const)
	test(`a page held in the dark by ${by} stays there, and goes back to what the theme says by then`, async () => {
		const page = fakePage(null);
		const world = globalThis as unknown as Record<string | symbol, unknown>;
		const before = { document: world.document, MutationObserver: world.MutationObserver };
		Object.assign(world, { document: page.document, MutationObserver: page.MutationObserver });
		try {
			if (by === "the page") holdMode("dark");
			else {
				const kept: Record<string, string> = { [remembered("look")]: ":root{}", [REMEMBERED_MODE]: "dark" };
				const localStorage = { getItem: (key: string) => kept[key] ?? null };
				class CSSStyleSheet {
					replaceSync() {}
				}
				new Function("window", "localStorage", "CSSStyleSheet", HEAD_SCRIPT)(world, localStorage, CSSStyleSheet);
			}
			assert.equal(page.now(), "dark");
			// Roam says the person's theme after us, and again when it changes
			page.document.documentElement.setAttribute("data-color-scheme", "light");
			await settle();
			assert.equal(page.now(), "dark");
			holdMode("dark");
			assert.equal(page.watching.size, 1, "the page takes over what the head script holds");
			// In one go with letting go: what was said last is still what comes back
			page.document.documentElement.removeAttribute();
			page.document.documentElement.setAttribute("data-color-scheme", "light");
			holdMode("light");
			holdMode(undefined);
			assert.equal(page.now(), "light");
			assert.equal(page.watching.size, 0);
			page.document.documentElement.removeAttribute();
			await settle();
			assert.equal(page.now(), null, "nothing holds it any more");
		} finally {
			delete world[Symbol.for(HELD)];
			Object.assign(world, before);
		}
	});

test("Skinner does not let go of what a skin saved as a plugin holds", () => {
	const page = fakePage(null);
	const world = globalThis as unknown as Record<string | symbol, unknown>;
	const before = { document: world.document, MutationObserver: world.MutationObserver };
	Object.assign(world, { document: page.document, MutationObserver: page.MutationObserver });
	try {
		Object.assign(new Function(`return (${HOLD})("dark")`)(), { by: "a-saved-skin" });
		holdMode(undefined);
		assert.equal(page.now(), "dark");
		holdMode("light");
		holdMode(undefined);
		assert.equal(page.now(), null, "one it took over it does let go");
	} finally {
		delete world[Symbol.for(HELD)];
		Object.assign(world, before);
	}
});

test("two plugins that hold the page in different modes do not go on for ever", async () => {
	const page = fakePage(null);
	const world = globalThis as unknown as Record<string | symbol, unknown>;
	const before = { document: world.document, MutationObserver: world.MutationObserver };
	Object.assign(world, { document: page.document, MutationObserver: page.MutationObserver });
	try {
		let answers = 0;
		const other = new page.MutationObserver(() => {
			if (page.now() !== "dark" && ++answers < 1_000) page.document.documentElement.setAttribute("data-color-scheme", "dark");
		});
		other.observe();
		holdMode("light");
		await settle();
		assert.ok(answers < 50, `${answers} answers`);
		other.disconnect();
	} finally {
		holdMode(undefined);
		delete world[Symbol.for(HELD)];
		Object.assign(world, before);
	}
});
