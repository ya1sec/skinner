// Who is who: what a project, an answer and a session at work are signed with. Roam draws a folder and a spinner; a
// recipe asks for signs, for toys, for Roam's own or for nothing.

import { P } from "./names.ts";
import { palette } from "./modes.ts";
import type { Recipe } from "./recipe.js";
import { HUES, SIGNS, sign, squares } from "./signs.ts";
import { colors, rem } from "./tokens.ts";
import { TOYS, toy } from "./toys.ts";

/** The first row under a person's words: where an answer begins, whatever it begins with. */
const SIGNED = "[data-row-key]:has(> [data-transcript-user]) + [data-row-key]:not(:has(> [data-transcript-user]))";
/** That row in the last turn, while the turn is still at work. */
const LIVE = `${SIGNED}:not(:has(~ [data-row-key] > [data-transcript-user])):is(:has([data-transcript-working]), :has(~ [data-row-key] [data-transcript-working]))`;
const PLACE = `[data-coding-item-of="place"] > ${P("rail_line")} ${P("rail_leadIcon")}`;
const DIGITS = [..."0123456789abcdef"];

export function faces(recipe: Recipe): string {
	if (recipe.faces === "hermes") return "";
	if (recipe.faces === "none") return `${PLACE} { display: none; }`;
	const { strong, size } = recipe.type;
	const { of } = colors(recipe);
	const accent = palette(recipe, "light").accent;
	const toys = recipe.faces === "toys";
	// Sixteen squares want a little more room than three
	const px = toys ? 16 : 12;
	return `
/* A project wears a face of its own instead of a folder, one for each last digit of its id */
${PLACE} > svg { display: none; }
${PLACE}::before { content: ""; inline-size: ${rem(px)}; block-size: ${rem(px)}; ${toys ? `background: var(--sk-toy, ${toy("moth", accent)}) center / 100% 100% no-repeat;` : `background: var(--sk-hue, var(--sk-accent)); mask: var(--sk-sign) center / 100% 100% no-repeat;`} }
${toys ? "" : `--sk-sign: ${sign("ring")};\n--sk-all: ${squares("all")};`}

/* Where a session stands: squares too. News is one, work is all nine, a failure is a cross */
[data-session-mark]:not([data-session-mark="idle"]) > * { display: none; }
[data-session-mark]:not([data-session-mark="idle"])::before { content: ""; inline-size: ${rem(12)}; block-size: ${rem(12)}; background: ${of("accent")}; mask: ${squares([4])} center / ${rem(24)} no-repeat; }
[data-session-mark="failed"]::before { background: ${of("bad")}; mask: ${sign("saltire")} center / 100% no-repeat; }

/* Every answer is signed, over its first line */
${SIGNED}::before {
	content: "Pi" / "";
	display: block;
	block-size: ${rem(20)};
	margin-block-end: ${rem(4)};
	padding-inline-start: ${rem(px + 8)};
	background: ${toys ? toy("moth", accent) : sign("ring", accent)} 0 50% / ${rem(px)} ${rem(px)} no-repeat;
	font-size: ${rem(size)};
	font-weight: ${strong};
	line-height: ${rem(20)};
}
${toys ? busyToys(accent, px) : LIGHT}
${DIGITS.map((digit, index) => {
	const hue = HUES[index % HUES.length] as string;
	const wear = toys
		? `--sk-toy: ${toy(TOYS[index % TOYS.length] ?? "moth", hue)};`
		: `--sk-sign: ${sign(SIGNS[index % SIGNS.length] ?? "ring")}; --sk-hue: ${hue};`;
	return `[data-coding-item-of="place"][data-coding-item$="${digit}"] { ${wear} }`;
}).join("\n")}`;
}

/** Work under way in signs: a light goes over the nine squares. The turn's own sign carries it; a lone line keeps its mark. */
const LIGHT = `:is([data-transcript-working] > [data-working], [data-session-mark="working"], ${LIVE}) {
	--sk-light: linear-gradient(135deg, var(--sk-accent) calc(var(--sk-at) - 55%), color-mix(in srgb, var(--sk-accent) 20%, transparent) var(--sk-at), var(--sk-accent) calc(var(--sk-at) + 55%));
	animation: sk-pass 1.4s linear infinite;
}
[data-transcript-working] > [data-working] { background: var(--sk-light); mask: var(--sk-all) center / ${rem(12)} ${rem(12)} no-repeat; }
[data-session-mark="working"]:not([data-session-mark="idle"])::before { background: var(--sk-light); mask: var(--sk-all) center / 100% no-repeat; }
${LIVE}::before { background-image: var(--sk-light); mask: var(--sk-all) 0 50% / ${rem(12)} ${rem(12)} no-repeat, linear-gradient(#000 0 0) ${rem(20)} 0 / 100% 100% no-repeat; }
${LIVE} [data-transcript-working], ${LIVE} ~ [data-row-key] [data-transcript-working] { display: none; }
@media (prefers-reduced-motion: reduce) { :is([data-transcript-working] > [data-working], [data-session-mark="working"], ${LIVE}) { animation: none; --sk-light: linear-gradient(var(--sk-accent) 0 0); } }`;

/** Work under way in toys: Pi looks around and blinks. */
const busyToys = (accent: string, px: number): string => `
${LIVE}::before, [data-transcript-working] > [data-working] { background: ${toy("moth", accent, "busy")} 0 50% / ${rem(px)} ${rem(px)} no-repeat; }
[data-transcript-working] > [data-working] { mask: none; }
${LIVE} [data-transcript-working], ${LIVE} ~ [data-row-key] [data-transcript-working] { display: none; }
[data-session-mark="working"]:not([data-session-mark="idle"])::before { background: ${toy("moth", accent, "busy")} center / 100% no-repeat; mask: none; }`;
