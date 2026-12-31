// What tokens can't say: the shapes of the app's own parts. Every rule hangs on a hook that is there for scripts and
// tests too (`data-*`) or on the readable half of a class name (`card-module_root__…`, `chord_…_coding_main`), never on
// a hash. A part Roam renames goes back to its stock shape in the skin's colours; nothing breaks.

import { choices } from "./choices.ts";
import { control } from "./depth.ts";
import { faces } from "./faces.ts";
import { E, P } from "./names.ts";
import { mix, type Recipe, readable } from "./recipe.js";
import { colors, css, rem, standing } from "./tokens.ts";

/** What the page needs once, outside every selector. */
export const KEYFRAMES = `@property --sk-at { syntax: "<percentage>"; inherits: true; initial-value: 160%; }
@keyframes sk-pass { from { --sk-at: -60%; } to { --sk-at: 160%; } }`;

/** The parts' rules, to be nested in a selector at the root. */
export function parts(recipe: Recipe): string {
	const c = colors(recipe);
	const { both, ink, of } = c;
	const { strong, weight, size, reading, titleSize } = recipe.type;
	/** Quiet words, and a step up from them. */
	const quiet = "var(--semantic-color-text-secondary)";
	const loud = css(c.pair((p) => mix(p.ground, p.ink, p.q2)));
	const { radius, bubble, line, edge, buttons, depth, primary } = recipe.shape;
	const r = (share: number) => rem(radius * share);
	const stand = standing(recipe);
	const button = control(recipe);
	/** A hairline: on paper never thinner than the screen can draw, elsewhere as wide as the recipe says. */
	const hair = depth === "paper" ? `max(.5px, ${line}px)` : `${edge === 0 ? 0 : line}px`;
	/** A button's corner, or its own when the recipe leaves buttons round. */
	const corner = (round: string) => (buttons === "pill" ? "999px" : buttons === "square" ? "0px" : round);
	/** What the one loud button is made of. */
	const go = primary === "ink" ? { fill: of("ink"), words: of("ground") } : { fill: of("toggle"), words: of("onToggle") };

	return `
--sk-edge: ${ink(edge, Math.min(1, edge * 1.35))};
--sk-rest: ${stand.rest};
--sk-paper: 0 0 0 ${hair} var(--sk-edge), var(--sk-rest);
--sk-ctl: ${button.edge};
--sk-ctl-fill: ${button.fill};
--sk-ctl-hover: ${button.hover};
--sk-ctl-press: ${button.press};
--sk-lit: ${css({ light: both.light.lift, dark: mix(both.dark.lift, both.dark.ink, 0.12) })};
--sk-print: ${ink(0.9, 0.25)};
--sk-ink: ${of("ink")};
--sk-ground: ${of("ground")};
--sk-lift: ${of("lift")};
--sk-card: ${of("card")};
--sk-accent: ${of("accent")};
--sk-soft: ${ink(0.055, 0.085)};
--sk-hover: ${ink(0.035, 0.05)};
--sk-press: ${ink(0.09, 0.12)};
--sk-row: ${r(0.64)};
--sk-button: ${corner(r(0.73))};
--sk-chip: ${corner(r(0.55))};
--sk-cardr: ${r(1.09)};
--sk-sheet: ${r(1.27)};
--sk-bubble: ${rem(bubble)};
font-feature-settings: "cv11", "ss03", "calt";
-webkit-font-smoothing: antialiased;

/* ---- The desk and the one sheet on it ---- */
[data-coding-app="desktop"] { background: ${of("panel")}; }
[data-coding-app="desktop"] > [data-coding-sidebar] { background: transparent; border-color: transparent; border-image: none; }
[data-coding-app="desktop"] > [data-coding-splitter]:not(:hover, :focus-visible, :active) { background: transparent; }
[data-coding-app="desktop"] > ${P("coding_main")} {
	margin: 8px 8px 8px 0;
	border-radius: var(--sk-sheet);
	background: ${of("ground")};
	box-shadow: var(--sk-paper);
	overflow: clip;
}
/* The person's own name stands in the window's top row; it follows the sheet it lies on */
[data-frame="app"]:has([data-coding-app="desktop"]) > [data-title-bar][data-top-bar="row"] { translate: -4px 10px; }
[data-account] { font-weight: ${weight}; color: ${quiet}; }
[data-account]:hover { color: ${of("ink")}; }

/* ---- Buttons: white paper or solid ink, never blue ---- */
${buttons === "round" ? "" : `:is(${E("button-module_root")}, ${E("icon-button-module_root")}, ${E("dropdown-trigger-module_trigger")}, ${E("segmented-control-module_root")}, ${E("segmented-control-module_item")}) { border-radius: var(--sk-button); }`}
${E("button-module_root")}[data-hierarchy="primary"] { box-shadow: ${depth === "raised" || depth === "hard" ? "var(--sk-ctl)" : depth === "none" ? "none" : "0 1px 2px rgb(0 0 0 / .12)"}; }
${E("button-module_root")}[data-hierarchy="secondary"] {
	--button-fill: var(--sk-ctl-fill);
	--button-fill-hover: var(--sk-ctl-hover);
	--button-fill-active: var(--sk-ctl-press);
	box-shadow: var(--sk-ctl);
}
${E("button-module_root")}:is([data-hierarchy="primary"], [data-hierarchy="secondary"]) { font-weight: ${strong}; padding-inline: ${rem(buttons === "pill" ? 13 : 11)}; }
${E("icon-button-module_root")}[data-hierarchy="secondary"]::before { --icon-button-fill: var(--sk-ctl-fill); --icon-button-fill-hover: var(--sk-ctl-hover); --icon-button-fill-active: var(--sk-ctl-press); box-shadow: var(--sk-ctl); }
${E("icon-button-module_root")}[data-hierarchy="primary"]::before { box-shadow: 0 1px 2px rgb(0 0 0 / .12); }

/* ---- Fields ---- */
${E("input-module_input")}, ${E("text-field-module_input")} { background: ${recipe.shape.controls === "outlined" ? "transparent" : of("field")}; }

/* ---- What floats: paper with one corner ---- */
:is(${E("menu-module_popup")}, ${E("dropdown-module_popup")}, ${E("popover-module_popup")}, ${E("search-dialog-module_popup")}, ${E("modal-module_popup")}) {
	background: ${css(c.pair((p) => p.lift))};
	border: 0;
	box-shadow: 0 0 0 ${hair} var(--sk-edge), ${stand.pop};
}
:is(${E("menu-module_popup")}, ${E("dropdown-module_popup")}, ${E("popover-module_popup")}) { border-radius: var(--sk-cardr); }
${E("dropdown-module_popup")}::after { border: 0; }
:is(${E("menu-module_item")}, ${E("dropdown-list-module_item")}) { border-radius: var(--sk-row); }
:is(${E("search-dialog-module_popup")}, ${E("modal-module_popup")}) { border-radius: var(--sk-bubble); box-shadow: 0 0 0 ${hair} var(--sk-edge), ${stand.high}; }

/* The chosen half of a switch lies on top, in the dark as well */
${E("segmented-control-module_item")}[data-pressed] { background: ${button.on.fill}; box-shadow: var(--sk-paper);${button.on.words === undefined ? "" : ` color: ${button.on.words};`} }

/* In a dialog, what a part calls the page is the dialog's own paper */
${E("modal-module_popup")}, ${E("dialog-module_popup")}, ${E("popover-module_popup")} { --semantic-color-background-canvas: var(--sk-lift); }

/* The command menu is a list, not a page of cards */
${E("search-dialog-module_list")} { gap: 1px; }
${E("search-dialog-module_result")} { padding-block: ${rem(8)}; border-radius: var(--sk-row); }

/* ---- The rail ---- */
[data-coding-rail-actions] { gap: ${rem(4)}; padding-block: ${rem(6)} ${rem(6)}; }
[data-coding-rail-actions] ${P("rail_top")} { min-block-size: 2rem; border-radius: var(--sk-button); background: var(--sk-ctl-fill); box-shadow: var(--sk-ctl); }
[data-coding-rail-actions] ${P("rail_top")}:hover { background: var(--sk-ctl-hover); }
[data-coding-rail-actions] [data-coding-new] { color: ${of("ink")}; font-weight: ${strong}; }
[data-coding-rail-actions] [data-coding-new], [data-coding-rail-actions] [data-coding-new]:is(:hover, :active) { background: transparent; }
[data-command-menu-button] { min-block-size: 2rem; border-radius: var(--sk-row); }
${P("rail_line")} { border-radius: var(--sk-row); }
[data-coding-item-of="place"] > ${P("rail_line")} [data-coding-row-name] { color: ${of("ink")}; font-weight: ${strong}; }
${P("rail_line")}:has([data-active]) { background: ${ink(0.075, 0.1)}; }
[data-coding-rail-foot] { border-color: transparent; }
[data-coding-rail-foot] svg { inline-size: 1rem; block-size: 1rem; }
[data-coding-rail-foot] [data-icon-button], [data-coding-rail-collapse] { color: ${quiet}; }
[data-coding-rail-foot] :is([data-icon-button], [data-coding-rail-collapse]):hover { color: ${of("ink")}; }

/* ---- Tabs: words, with a soft ground under the one you read when there are several ---- */
[data-pane-tabs] { background: transparent; }
[data-pane-tabs]::after { border-color: transparent; }
[data-pane-tab][data-active] { background: transparent; }
[data-pane-tab]::before { z-index: -1; inset: 4px 2px; border: 0; border-radius: var(--sk-row); }
[data-pane-tabs]:not([data-pane-solo]) [data-pane-tab][data-active]::before { background: var(--sk-soft); }
[data-pane-tabs] [data-icon-button] { color: ${quiet}; }

/* The narrow page draws its tabs with parts of its own */
[data-coding-strip] { background: transparent; }
[data-coding-strip]::after { border-color: transparent; }
${P("coding_stripTab")}, ${P("coding_stripTab")}[data-active] { background: transparent; }
${P("coding_stripTab")}::before { z-index: -1; inset: 3px 2px; border: 0; border-radius: var(--sk-row); }
[data-coding-strip]:has([data-coding-strip-views] ${P("coding_stripTab")}) ${P("coding_stripTab")}[data-active]::before { background: var(--sk-soft); }
${P("coding_stripTab")}:not([data-active]):hover::before { background: var(--sk-hover); }
${P("coding_stripList")} { padding-inline-start: 4px; }
/* A request waiting for an answer is a sheet like any other card, in its own colour */
[data-reveal-border] { border-color: transparent; border-radius: var(--sk-cardr); background: ${of("asked")}; box-shadow: var(--sk-paper); }
/* Times are quiet already; Roam thins them once more, past what can be read */
:is(${P("rail_sessionTime")}, ${P("rows_answerTime")}) { color: var(--semantic-color-text-secondary); }
${P("rows_saidTime")} { color: ${css(c.pair((p) => readable(mix(p.mine, p.onMine, 0.62), [p.mine])))}; }
/* No rule under a title row with nothing in it */
[data-coding-title-row] { border-color: transparent; }

/* ---- The conversation ---- */
[data-transcript-user] ${E("message-module_bubble")} { background: ${of("mine")}; color: ${of("onMine")}; border-radius: var(--sk-bubble); border: 0; box-shadow: none; font-size: ${rem(reading)}; }
${E("ticker-module_line")}::before { border-radius: var(--sk-row); inset-inline: -8px; }
/* What was done is a line to read past, closer to the words it led to */
${E("ticker-module_root")} { --semantic-dimension-size-large: 1.75rem; }

${E("table-module_container")} { border: 0; border-radius: var(--sk-cardr); background: var(--sk-card); box-shadow: var(--sk-paper); }
${E("table-module_headerCell")} { color: ${quiet}; font-weight: ${weight}; }
${E("table-module_cell")} { font-size: ${rem(size)}; }
${E("table-module_cell")}:first-child { padding-inline-start: ${rem(14)}; }
[data-code-snippet] { border: 0; border-radius: var(--sk-cardr); background: ${of("inset")}; box-shadow: 0 0 0 ${hair} var(--sk-edge); }
${E("blockquote-module_root")} { padding-inline-start: ${rem(14)}; color: ${loud}; }
${E("blockquote-module_root")}::before { content: ""; inset-block: ${rem(3)}; inset-inline-start: 0; inline-size: 2px; border-radius: 1px; background: ${ink(0.16, 0.2)}; }
[data-chip-kind] { --chip-fill: var(--sk-ctl-fill); --chip-edge: transparent; border-radius: var(--sk-chip); box-shadow: var(--sk-ctl); }
[data-chip-kind]:is(button, [role="button"]):hover, button:hover > [data-chip-kind] { --chip-fill: var(--sk-ctl-hover); }

/* ---- A new session ---- */
${P("coding_startHead")} :is(h1, h2, h3, [class*="heading-module_"]) { font-size: ${rem(titleSize - 4)}; line-height: 1.4; }
${P("show_around_chip")} { border: 0; border-radius: var(--sk-button); padding-inline: ${rem(11)}; background: var(--sk-ctl-fill); box-shadow: var(--sk-ctl); font-size: ${rem(size)}; font-weight: ${strong}; }
${P("show_around_chip")}:hover { background: var(--sk-ctl-hover); }

/* ---- Home: the desk itself, with cards on it ---- */
[data-frame="app"]:has([data-home-app]), [data-frame="app"]:has([data-home-app]) > [data-title-bar] { background: ${of("panel")}; border-color: transparent; }
[data-home-welcome] h1 { font-size: ${rem(titleSize - 4)}; line-height: 1.4; }
[data-app-tile] { border-color: transparent; border-radius: var(--sk-cardr); background: var(--sk-lift); box-shadow: var(--sk-paper); }
[data-app-tile]:hover { border-color: transparent; background: linear-gradient(var(--sk-hover), var(--sk-hover)), var(--sk-lift); }
${P("app_tile_title")} { font-size: ${rem(reading)}; font-weight: ${strong}; line-height: 1.4; }
${P("act_title")} { font-size: ${rem(reading)}; font-weight: ${strong}; }
${P("act_meta")} { font-size: ${rem(size)}; font-weight: ${weight}; }
[data-mini] { border-color: transparent; border-radius: var(--sk-button); background: var(--sk-ctl-fill); box-shadow: var(--sk-ctl); color: ${of("ink")}; }
[data-mini] svg { fill: ${of("ink")}; }
${P("value_rows_rows")} { border: 0; border-radius: var(--sk-cardr); background: var(--sk-lift); box-shadow: var(--sk-paper); overflow: clip; }
${P("value_rows_rows")} > ${P("value_rows_row")} { padding-inline: ${rem(12)}; border-radius: 0; }
${P("value_rows_rows")} > ${P("value_rows_row")}:last-child::after { border-color: transparent; }
${P("value_rows_key")} { font-size: ${rem(size)}; line-height: 1.5; }
:is(${P("value_rows_value")}, ${P("value_rows_detail")}) { font-size: ${rem(size)}; font-weight: ${weight}; }

/* The mark in the rail and on the start page is drawn with fixed colours; give it the logo tokens the rest follows */
rect[fill="rgb(79 142 179)"] { fill: var(--semantic-color-logo-symbol-1); }
rect[fill="rgb(228 138 122)"] { fill: var(--semantic-color-logo-symbol-2); }
rect[fill="rgb(234 182 93)"] { fill: var(--semantic-color-logo-symbol-3); }

/* ---- The message box ---- */
/* Roam lays a fade over the words above the box; the box stands in front of it, so its edge stays whole */
[data-composer] { position: relative; z-index: 4; }
[data-composer] ${E("composer-module_inputGroup")} {
	--composer-radius: var(--sk-bubble);
	background: ${of("field")};
	border-color: transparent;
	box-shadow: var(--sk-paper);
}
[data-composer] ${E("composer-module_inputGroup")}:hover:not([data-disabled]) { background: ${of("field")}; }
[data-composer] ${E("composer-module_prompt")} { font-size: ${rem(reading)}; }
[data-composer] :is([data-composer-send], [data-composer-stop]) { color: ${go.words}; }
[data-composer] :is([data-composer-send], [data-composer-stop])::before { inline-size: 1.75rem; block-size: 1.75rem; border-radius: var(--sk-button); background: ${go.fill}; }
[data-composer] :is([data-composer-send], [data-composer-stop]):hover:not([data-disabled])::before { background: ${css(c.pair((p) => (primary === "ink" ? mix(p.ink, p.ground, 0.16) : mix(p.toggle, p.onToggle, 0.14))))}; }
[data-composer] [data-composer-send][data-disabled] { opacity: 1; color: ${ink(0.4, 0.4)}; }
[data-composer] [data-composer-send][data-disabled]::before { background: var(--sk-soft); }
[data-composer] [data-composer-attach] { color: ${quiet}; }
[data-composer-footer] { color: ${quiet}; }
[data-composer-footer] [data-providers-picker], [data-composer-footer] [data-providers-name] { color: ${quiet}; font-weight: ${weight}; }
[data-composer-footer] [data-providers-picker]:is(:hover, [data-popup-open]), [data-composer-footer] [data-providers-picker]:is(:hover, [data-popup-open]) * { color: ${of("ink")}; }
${faces(recipe)}
${choices(recipe)}
`;
}
