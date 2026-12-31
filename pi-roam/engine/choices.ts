// The choices of a recipe that change a shape. Each is said over the parts' own rules, and only when it is not what
// those draw already.

import { E, P } from "./names.ts";
import { palette } from "./modes.ts";
import { contrast, mix, type Recipe, stack } from "./recipe.js";
import { colors, css, rem } from "./tokens.ts";

const quiet = "var(--semantic-color-text-secondary)";
/** The person's words, and the row they stand in. */
const SAID = `[data-transcript-user] ${E("message-module_bubble")}`;
const REPLY = "[data-transcript-answer] > [data-transcript-markdown]";
/** The row you are on: in the rail, in the settings, in a list of pages. */
const ACTIVE = `:is(${P("rail_line")}:has([data-active]), ${E("side-navigation-module_link")}[aria-current="page"]:not([data-coding-row]))`;
/** Headings, and names that stand as one. */
const TITLES = `:is(${E("heading-module_heading")}, ${E("linked-heading-module_heading")}, ${E("page-header-module_title")}, ${E("modal-module_title")}, ${E("popover-module_title")}, ${E("drawer-module_title")}, ${E("empty-state-module_title")}, [data-home-welcome] h1, ${P("app_tile_title")}):not([data-reveal-border] *)`;
/** Small words over a group. */
const LABELS = `:is(${E("menu-module_groupLabel")}, ${E("dropdown-list-module_groupLabel")}, ${E("suggestions-module_groupLabel")}, ${E("side-navigation-module_groupLabel")}, ${E("table-module_headerCell")}, [data-coding-archive-name])`;
/** The sheet the chat lies on. */
const MAIN = `[data-coding-app] > ${P("coding_main")}`;

const GRAIN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .13 0"/></filter><rect width="180" height="180" filter="url(#n)"/></svg>')}")`;

export function choices(recipe: Recipe): string {
	const { shape, chat, type, paper, motion, space } = recipe;
	const c = colors(recipe);
	const { ink, of } = c;
	const out: string[] = [];
	const line = `max(1px, ${shape.line}px)`;

	// The row you are on
	if (shape.active === "bar")
		out.push(`${ACTIVE}, ${ACTIVE}:hover { border-radius: 0; background: transparent; box-shadow: inset 3px 0 0 var(--sk-accent); }`);
	if (shape.active === "invert")
		out.push(`${ACTIVE}, ${ACTIVE}:hover {
	--semantic-color-text-primary: var(--sk-ground);
	--semantic-color-text-secondary: ${css(c.pair((p) => mix(p.ink, p.ground, 0.78)))};
	--semantic-color-icon-primary: var(--sk-ground);
	--semantic-color-icon-secondary: ${css(c.pair((p) => mix(p.ink, p.ground, 0.78)))};
	--semantic-color-background-fill-ghost-neutral-hover: ${css(c.pair((p) => mix(p.ink, p.ground, 0.2)))};
	background: var(--sk-ink);
	color: var(--sk-ground);
}
${ACTIVE} :is(a, [data-coding-row-name]) { color: inherit; }`);

	// The name over the chat
	if (shape.title === "pill")
		out.push(`[data-pane-tabs] [data-pane-tab][data-active]::before, [data-coding-strip] ${P("coding_stripTab")}[data-active]::before, [data-pane-tabs]:not([data-pane-solo]) [data-pane-tab][data-active]::before { border-radius: ${shape.buttons === "pill" ? "999px" : "var(--sk-row)"}; background: var(--sk-lift); box-shadow: var(--sk-paper); }
[data-pane-tabs] ${E("tabs-module_list")}, [data-coding-strip] ${P("coding_stripList")} { padding-inline-start: 8px; }`);
	if (shape.title === "bar")
		out.push(`[data-pane-tabs]::after, [data-coding-strip]::after { border-color: var(--sk-edge); border-block-end-width: ${shape.line}px; }
[data-pane-tabs] [data-pane-tab][data-active]::before, [data-coding-strip] ${P("coding_stripTab")}[data-active]::before, [data-pane-tabs]:not([data-pane-solo]) [data-pane-tab][data-active]::before { inset: auto 10px 0; block-size: 2px; border-radius: 0; background: var(--sk-accent); }`);

	// One flat window instead of a sheet on a desk
	if (!shape.sheets)
		out.push(`[data-coding-app="desktop"] > ${P("coding_main")} { margin: 0; border-radius: 0; box-shadow: -${shape.line}px 0 0 var(--sk-edge); }
[data-frame="app"]:has([data-coding-app="desktop"]) > [data-title-bar][data-top-bar="row"] { translate: none; }`);

	// The person's words
	// What is named in a message (a file, a skin) stands in the message's own ink where its ground has a colour
	if (chat.mine === "bubble" && Object.values(c.both).some((p) => contrast(p.mine, p.ground) > 1.5))
		out.push(`[data-transcript-user] [data-chip-kind] { background: color-mix(in srgb, currentColor 16%, transparent); color: inherit; box-shadow: none; border-color: transparent; }
[data-transcript-user] [data-chip-kind] :is(span, svg) { color: inherit; fill: currentColor; }`);
	if (chat.mine !== "bubble") {
		out.push(`${P("rows_saidTime")} { color: ${quiet}; }`);
		if (chat.mine === "tint")
			out.push(`${SAID} { background: ${css(c.pair((p) => mix(p.ground, p.mine, 0.16)))}; color: var(--sk-ink); }`);
		if (chat.mine === "outline")
			out.push(`${SAID} { background: transparent; color: var(--sk-ink); box-shadow: inset 0 0 0 ${line} var(--sk-accent); }`);
		if (chat.mine === "plain")
			out.push(`${SAID} { padding-inline: 0; background: transparent; color: ${of("link")}; font-weight: ${type.strong}; }`);
		if (chat.mine === "rule")
			out.push(`[data-transcript-user]${E("message-module_root")}[data-align="end"]:has(> ${E("message-module_bubble")}) { grid-template-areas: "bubble actions ." "footer footer footer"; grid-template-columns: fit-content(100%) auto minmax(0, 1fr); }
${SAID} { max-inline-size: 40rem; padding: 2px 0 2px 16px; border-radius: 0; background: transparent; color: var(--sk-ink); font-weight: ${type.strong}; box-shadow: inset 3px 0 0 var(--sk-accent); }`);
	}

	// Pi's
	if (chat.theirs !== "plain") {
		const room = `${rem(10 * space)} ${rem(14)}`;
		out.push(
			chat.theirs === "bubble"
				? `${REPLY} { inline-size: fit-content; max-inline-size: 100%; padding: ${room}; border-radius: var(--sk-bubble); background: ${of("theirs")}; }`
				: `${REPLY} { padding: ${room}; border-radius: var(--sk-cardr); background: var(--sk-card); box-shadow: var(--sk-paper); }`,
			// A short answer stands a little lower than its neighbours; in a box of its own it is in the middle
			`${REPLY} > ${E("markdown-module_root")} { padding-block: 0; }`,
			`${REPLY} :is(${E("table-module_container")}, [data-code-snippet]) { background: ${of("inset")}; box-shadow: 0 0 0 ${shape.edge === 0 ? 0 : shape.line}px var(--sk-edge); }`,
		);
	}

	// On a page without edges or shadows, a message box in the page's own colour would be lost
	if (shape.depth === "none" && (shape.edge === 0 || shape.line === 0))
		out.push(`[data-composer] ${E("composer-module_inputGroup")}, [data-composer] ${E("composer-module_inputGroup")}:hover:not([data-disabled]), ${E("input-module_input")}, ${E("text-field-module_input")} { background: ${css(c.pair((p) => (contrast(p.field, p.ground) < 1.06 ? mix(p.ground, p.ink, 0.055) : p.field)))}; }`);

	// Without lines, what you tick still has to be seen
	if (shape.line < 0.5) out.push(`:is(${E("radio-module_radio")}, ${E("checkbox-module_root")})::before { border-width: 1px; }`);

	// Words
	if (type.caps === true)
		out.push(`${LABELS} { font-size: ${rem(Math.max(10.5, type.size - 2))}; letter-spacing: .08em; text-transform: uppercase; }`);
	if (type.title !== undefined && type.title !== type.sans)
		out.push(`${TITLES} { font-family: ${stack(type.title)}; font-weight: ${type.titleWeight}; letter-spacing: -.01em; }`);

	// Room between things
	if (space !== 1)
		out.push(`[data-row-key] { padding-block: ${rem(8 * space)}; }
${P("rail_link")} { padding-block: calc(var(--semantic-dimension-space-control-padding-block-small) * ${space}); }`);

	// The paper under the chat
	const pattern = {
		plain: "",
		wash: `radial-gradient(120% 90% at 50% 0%, ${c.tint("accent", 0.09)}, transparent 70%)`,
		dots: `radial-gradient(circle at 1px 1px, ${ink(0.12)} 1px, transparent 1.4px) 0 0 / 18px 18px`,
		grid: `linear-gradient(${ink(0.06)} 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, ${ink(0.06)} 1px, transparent 1px) 0 0 / 24px 24px`,
		lines: `linear-gradient(transparent 23px, ${ink(0.06)} 23px) 0 0 / 100% 24px`,
		grain: GRAIN,
	}[paper];
	if (pattern !== "")
		out.push(`${MAIN}, [data-coding-app="desktop"] > ${P("coding_main")} { background: ${pattern}, var(--sk-ground); }
/* A flat fade over a pattern would show as a patch, so there the words themselves fade out */
${P("plain_list_fade")}, ${P("coding_dockLine")}::before { display: none; }
[data-transcript-scroller] { mask-image: linear-gradient(transparent, #000 2.5rem, #000 calc(100% - 1.5rem), transparent); }`);

	// Movement
	if (motion === "still")
		out.push(`*, *::before, *::after { transition-duration: 0s !important; }
:is([data-transcript-working] > [data-working], [data-session-mark], [data-row-key]) { animation: none; --sk-light: linear-gradient(var(--sk-accent) 0 0); }`);
	if (motion === "springy")
		out.push(`--semantic-transition-movement-popup: 260ms 0ms cubic-bezier(.3, 1.5, .5, 1);
--semantic-transition-movement-release: 320ms 0ms cubic-bezier(.3, 1.6, .5, 1);
--semantic-number-scale-popup: .94;
@media (prefers-reduced-motion: no-preference) {
	:is(${E("button-module_root")}, ${E("icon-button-module_root")}, [data-chip-kind], [data-app-tile]):active:not([data-disabled], [data-popup-open]) { scale: .96; }
}`);

	out.push(asked(recipe));
	return out.join("\n");
}

/**
 * A request, where its colour needs a stronger ink than the page does. What a person is asked to allow is also set in
 * the computer's own fonts: a skin's font may draw its letters any way it likes, and here they have to be the letters.
 */
function asked(recipe: Recipe): string {
	const c = colors(recipe);
	const both = [palette(recipe, "light"), palette(recipe, "dark")];
	const at = (share: "a2" | "a3") => css(c.pair((p) => mix(p.asked, p.onAsked, p[share])));
	const own = both.some((p) => p.onAsked !== p.ink);
	const out: string[] = [];
	if (own || both.some((p) => p.a2 !== p.q2 || p.a3 !== p.q3))
		out.push(`--semantic-color-text-secondary: ${at("a3")};
	--semantic-color-text-on-secondary-fill: ${at("a2")};
	--semantic-color-icon-secondary: ${at("a3")};`);
	if (own)
		out.push(`--semantic-color-text-primary: ${c.of("onAsked")};
	--semantic-color-text-information: ${c.of("onAsked")};
	--semantic-color-border-primary: ${at("a3")};
	--semantic-color-text-code: ${c.of("onAsked")};
	--semantic-color-text-link: ${c.of("onAsked")};
	--semantic-color-icon-primary: ${c.of("onAsked")};
	--semantic-color-background-canvas: ${c.of("askedWell")};
	--semantic-color-background-surface: ${c.of("askedWell")};
	--semantic-color-background-fill-primary: ${c.of("onAsked")};
	--semantic-color-background-fill-primary-hover: ${at("a2")};
	--semantic-color-background-fill-primary-active: ${at("a2")};
	--semantic-color-text-on-primary-fill: ${c.of("asked")};
	--sk-lift: ${c.of("askedWell")};
	--sk-ctl-fill: ${c.of("askedWell")};
	--sk-ink: ${c.of("onAsked")};
	--sk-ground: ${c.of("asked")};
	color: ${c.of("onAsked")};`);
	const plain = ["system", "Inter"].includes(recipe.type.sans);
	const mono = recipe.type.mono === "system-mono";
	if (!plain || !mono)
		out.push(`--semantic-font-family-ui: ${stack(plain ? recipe.type.sans : "system")};
	--semantic-font-family-prose: ${stack(plain ? recipe.type.sans : "system")};
	--semantic-font-family-code: ${stack("system-mono", "mono")};`);
	const rules = out.length === 0 ? "" : `[data-reveal-border] {\n\t${out.join("\n\t")}\n}`;
	return plain && mono
		? rules
		: `${rules}
[data-reveal-border] :not(svg, svg *) { font-family: ${stack(plain ? recipe.type.sans : "system")}; }
[data-reveal-border] :is(pre, code, pre *, code *) { font-family: ${stack("system-mono", "mono")}; }`;
}
