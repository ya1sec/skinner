// A recipe's own rules. They come from people, agents and files, so they are parsed and rebuilt from what is allowed
// (`cleanCSS`), may not take the window, and never reach a request, Skinner's panel, or the page while a request waits.
// Browser only: the browser's own parser reads them.

import { P } from "./names.ts";
import { cleanCSS, lands } from "./recipe.js";

/** Marks the panel, so no skin's rule reaches the controls that would undo it. */
export const PANEL = "data-skinner-panel";

/** The names an agent writes for the app's parts, so a skin outlives a renamed class. */
const PARTS: Readonly<Record<string, string>> = {
	$SIDE: "[data-coding-sidebar]",
	$MAIN: `${P("coding_main")}`,
	$TOOL: "[data-pane-body]:not(:has([data-composer]))",
	$MINE: "[data-transcript-user] [class*=\"message-module_bubble__\"]",
	$THEIRS: "[data-transcript-answer] > [data-transcript-markdown]",
	$CODE: "[data-code-snippet]",
	$TABLE: "[class*=\"table-module_container__\"]",
	$BOX: "[data-composer] [class*=\"composer-module_inputGroup__\"]",
	$BOT: "[data-coding-item] > div:first-child",
	$TITLE: "[data-pane-tab]",
	$MENU: ":is([class*=\"menu-module_popup__\"], [class*=\"dropdown-module_popup__\"], [class*=\"popover-module_popup__\"])",
	$ITEM: ":is([class*=\"menu-module_item__\"], [class*=\"dropdown-list-module_item__\"])",
	$FIELD: ":is([class*=\"input-module_input__\"], [class*=\"text-field-module_input__\"])",
};

/** What stands around everything: a rule that lands here hides the app and never dresses it. */
const WINDOW = "[data-frame], [data-frame] > main, [data-coding-app], [data-title-bar], [role='status']";

/** Adds nothing to what a selector picks (no element has this id) and outweighs every class and attribute. */
const HEAVY = ":not(#_)";
/** Strings and attribute tests, which may hold anything, and the two ways to say where the scope starts. */
const START = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\\.|(:scope(?![\w-])|&)/g;

/**
 * A selector list that beats the app's own rules and the skin's, all written with classes and attributes. A recipe's
 * rules are said after those and meant to win; without this they only did with `!important`.
 */
export function outrank(selectors: string): string {
	return apart(selectors)
		.map((one) => {
			let said = false;
			const heavier = one.replace(START, (all, start: string | undefined) => {
				if (start === undefined || said) return all;
				said = true;
				return `${start}${HEAVY}`;
			});
			return said ? heavier : `:scope${HEAVY} ${one}`;
		})
		.join(", ");
}

/** The selectors of a list, by the commas that stand outside brackets and strings. */
function apart(list: string): string[] {
	const out: string[] = [];
	let deep = 0;
	let quote = "";
	let from = 0;
	for (let i = 0; i < list.length; i++) {
		const letter = list[i] as string;
		if (letter === "\\") i++;
		else if (quote !== "") quote = letter === quote ? "" : quote;
		else if (letter === '"' || letter === "'") quote = letter;
		else if (letter === "(" || letter === "[") deep++;
		else if (letter === ")" || letter === "]") deep--;
		else if (letter === "," && deep === 0) {
			out.push(list.slice(from, i).trim());
			from = i + 1;
		}
	}
	return [...out, list.slice(from).trim()];
}

/** The rules of a recipe as a page may take them, and what was left out of them. */
export function extraCSS(written: string | undefined): { readonly css: string; readonly dropped: readonly string[] } {
	if (written === undefined || written.trim() === "") return { css: "", dropped: [] };
	const named = written.replace(/\$[A-Z]+\b/g, (name) => PARTS[name] ?? name);
	const { css, dropped } = cleanCSS(named);
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(css);
	const around = [...document.querySelectorAll(WINDOW)];
	let took = 0;
	const walk = (rules: CSSRuleList | CSSStyleRule, within: CSSStyleSheet | CSSGroupingRule | CSSStyleRule): void => {
		const list = [...(rules as CSSRuleList)];
		for (let index = list.length - 1; index >= 0; index--) {
			const rule = list[index];
			if (rule instanceof CSSStyleRule && around.some((element) => lands(rule.selectorText, element))) {
				within.deleteRule(index);
				took++;
			} else if (rule !== undefined && "cssRules" in rule && !(rule instanceof CSSKeyframesRule))
				walk(rule.cssRules as CSSRuleList, rule as CSSGroupingRule);
		}
	};
	walk(sheet.cssRules, sheet);
	// A rule inside another takes its weight from that one
	const weigh = (rules: CSSRuleList): void => {
		for (const rule of rules)
			if (rule instanceof CSSStyleRule) rule.selectorText = outrank(rule.selectorText);
			else if ("cssRules" in rule && !(rule instanceof CSSKeyframesRule)) weigh(rule.cssRules as CSSRuleList);
	};
	weigh(sheet.cssRules);
	const kept = [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
	if (kept === "") return { css: "", dropped: took > 0 ? [...dropped, "a rule for the whole window"] : dropped };
	return {
		css: `@scope (:root[data-skinner]:not(:has([data-reveal-border])) > body) to ([${PANEL}], [data-reveal-border], [data-preference-choice], [role="alertdialog"]) {\n${kept}\n}\n`,
		dropped: took > 0 ? [...new Set([...dropped, "a rule for the whole window"])] : dropped,
	};
}
