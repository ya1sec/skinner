// What an agent needs to know to make a skin, in English (prompts are never translated). A message from the panel
// carries the part it needs; the `guide` tool gives any part on demand. The craft rules are Skinner's own, from its
// Hermes edition, where they were learned.

import type { Doing } from "./contract.ts";

const RECIPE = `A recipe is one JSON object. Skinner turns it into the whole app: every page, menu, card and state, light and dark. You only decide how it should look. Leave out what you have no opinion on; it is worked out from the rest.

{
  "name": "two or three words of its own",
  "feels": "one plain sentence, what it is like to sit in front of it",
  "rules": ["up to eight short rules that make this look itself, e.g. 'color only in blocks, never in text'"],
  "from": [{ "title": "what the reference is", "url": "https://..." }],
  "colors": {
    "light": { "ground": "#hex", "ink": "#hex", "accent": "#hex" },
    "dark":  { "ground": "#hex", "ink": "#hex", "accent": "#hex" }
  },
  "type": { "sans": "Font Name", "mono": "Font Name", "title": "Font Name", "size": 14, "reading": 14, "weight": 400, "strong": 600, "tracking": 0, "titleSize": 28, "titleWeight": 400, "caps": false },
  "shape": { "radius": 0-24, "bubble": 0-24, "edge": 0-1, "line": 0-3, "buttons": "pill | round | square", "controls": "filled | outlined", "primary": "ink | accent", "active": "fill | bar | invert", "title": "pill | bar | plain", "depth": "none | soft | hard | glow | raised | paper", "sheets": true },
  "chat": { "mine": "bubble | tint | outline | rule | plain", "theirs": "bubble | card | plain" },
  "space": 0.8-1.3, "motion": "still | quiet | springy", "faces": "marks | toys | hermes | none", "paper": "plain | dots | grid | lines | grain | wash"
}

Colors, per mode, all #hex. Needed: ground (the page), ink (text), accent (the one color). Optional: panel (the sidebar), card, lift (menus and dialogs), mine and onMine (the person's message and its text), theirs (a reply's bubble), asked (questions and requests), inset (a code block), field (the message box and inputs), knob, soft, link, toggle, focus, good, warn, bad. Measure them from the reference; do not guess.
Dark is not light turned over. Decide what the same thing looks like at night: which color becomes the ground, whether the accent glows or dims.
Some looks exist in one mode alone, such as a glowing tube or a night sky. For those write "only": "dark" (or "light") in colors and give that mode's colors; the app then stays in it whatever theme the person has chosen. Never put a dark ground under light. For every other skin leave "only" out: most people want both.
type.size is the app: rows, buttons, labels. type.reading is the chat, and may be a pixel or two larger. type.title is for names and headings only. Fonts are names from Bunny Fonts, which carries the Google Fonts catalog, or "system", "system-serif", "system-mono", "system-rounded". If the reference's own typeface is not there, pick the nearest that is and say so.
shape.edge is how strong hairlines are, as a share of the ink: 0 none, 0.11 quiet, 1 solid ink. shape.line is their width in pixels. Corners: radius for cards and panels, bubble for messages and the message box. sheets false lays the chat flush against the sidebar instead of floating on it.
shape.title is the tabs over the chat. shape.active is the chosen row in the sidebar.
chat.mine "rule" sets the person's words as a headed line with a bar beside it, like a script; "plain" has no container at all.
shape.depth "paper" is one sheet of ground lying on panel, and every button, field and card on it wears the same thin edge and small shadow. It wants panel a shade off ground, a low edge, and replies "plain". "raised" is thicker, like moulded keys; "hard" is a printed offset; "glow" is light.
faces are what projects and Pi's answers are signed with: "marks" small signs of up to nine squares, "toys" little characters, "hermes" the app's own icons, "none" nothing.`;

const CRAFT = `What separates a finished skin from a colored one, in this order:
1. Spend little. One accent, on small live things only. If the reference is colorful, choose the one place its color goes and keep the rest neutral.
2. Rank with strength, not size: one text size, two weights at most 100 to 200 apart, quieter grays for what matters less.
3. Let corners step down: bubble the largest, radius for cards, and never a hard line where a shade would do. edge above 0.15 is a statement.
4. The ground and the panel differ by two or three percent, no more. In the dark, cards are lighter than the ground.
5. Take the reference's proportions and restraint, not its motifs. A skin is worked in for hours.`;

const EXTRA = `"css" may hold extra rules, under 6000 characters, only for what no field can say. Prefer leaving it out. Write these names for the parts, not selectors of your own, so the skin survives an update: $SIDE sidebar, $MAIN the chat's sheet, $TOOL panels beside the chat, $MINE the person's message, $THEIRS a reply, $CODE a code block, $TABLE a table, $BOX the message box, $BOT a row in the sidebar, $TITLE a tab over the chat, $MENU and $ITEM menus, $FIELD inputs. Your rules win over the app's and the skin's own, so write them plainly, without !important. For a color that differs by mode write light-dark(#hex, #hex), not a selector for the theme. It is filtered: no imports, no addresses, no fonts, no words through content, no rule for html, body or the whole window. It never reaches questions, requests or Skinner's own panel, and rests while one of those waits for an answer, so the skin has to stand without it.`;

const FIND = `Look for real things with a strong visual idea: print, objects, instruments, packaging, signage, places, screens. Prefer museums, archives and makers' own pages over image boards. Open each page and check that it is what you say it is. Eight to twelve, unlike each other, and none that is only "a nice palette".
Hand them over with the \`offer\` tool. \`image\` is the direct https address of the picture itself; \`why\` says what a skin could take from it, in a few words. The tool says which pictures did not load: replace those and offer again. The person picks in the panel, so do not make the skin yet.
Answer with one or two sentences.`;

const MAKE = `Find the one idea that makes the references recognisable and build on that; a skin that could have come from anywhere is a failure. Take their proportions, edges, type and restraint, not only their colors. Look at every picture and open every link before deciding.
Then save the whole recipe with the \`save\` tool. It answers what it corrected and which text is hard to read: fix those and save again before you answer. The person sees each version in their own app at once and can step back, so there is no need to ask first.
Answer with one or two plain sentences on the idea. Do not paste the recipe.`;

const CHANGE = `Change what they said is off and nothing else. If it can be read two ways, take the stronger one and say which.
- Prefer the field that explains the complaint over an exception for one place. Too heavy is usually edge, strong or mine, not one card.
- Change it enough to see: a difference they have to look for is a wasted turn.
- Hold the recipe's rules. If the request breaks one, the request wins, and the rule changes too.
Save only the fields that change with the \`save\` tool (null puts a field back to being worked out). Fix what it says is hard to read, if you caused it.
Answer with one sentence on what you changed. Do not paste the recipe.`;

export const TOPICS = ["recipe", "find", "make", "change"] as const;
export type Topic = (typeof TOPICS)[number];

/** A part of the guide. */
export function guide(topic: Topic): string {
	if (topic === "recipe") return [RECIPE, CRAFT, EXTRA].join("\n\n");
	if (topic === "find") return FIND;
	if (topic === "make") return [MAKE, RECIPE, CRAFT, EXTRA].join("\n\n");
	return [CHANGE, RECIPE, EXTRA].join("\n\n");
}

/** What a message from the panel wants, in one line above the guide. */
export const WANTED: Record<Doing, string> = {
	find: "The person is making a skin for this app in the Skinner panel and wants visual references to choose from.",
	make: "The person is making a skin for this app in the Skinner panel and wants you to make it.",
	change: "The person is making a skin for this app in the Skinner panel and wants this one changed.",
};
