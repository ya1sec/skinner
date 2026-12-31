# The recipe

A recipe is one JSON object. Hermes knows how to turn it into the whole app: every page, menu, card and state, light and dark. You only decide how it should look. Leave out what you have no opinion on; it is worked out from the rest.

{
  "name": "two or three words of its own",
  "feels": "one plain sentence, what it is like to sit in front of it",
  "rules": ["up to eight short rules that make this look itself, e.g. 'color only in blocks, never in text'"],
  "from": [{ "title": "what the reference is", "url": "https://..." }],
  "colors": {
    "accent": "fixed | bot",
    "light": { "ground": "#hex", "ink": "#hex", "accent": "#hex" },
    "dark":  { "ground": "#hex", "ink": "#hex", "accent": "#hex" }
  },
  "type": { "sans": "Font Name", "mono": "Font Name", "title": "Font Name", "size": 14, "reading": 14, "weight": 400, "strong": 600, "tracking": 0, "titleSize": 28, "titleWeight": 400, "caps": false },
  "shape": { "radius": 0-24, "bubble": 0-24, "edge": 0-1, "line": 0-3, "buttons": "pill | round | square", "controls": "filled | outlined", "primary": "ink | accent", "active": "fill | bar | invert", "title": "pill | bar | plain", "depth": "none | soft | hard | glow | raised | paper", "sheets": true },
  "chat": { "mine": "bubble | tint | outline | rule | plain", "theirs": "bubble | card | plain" },
  "space": 0.8-1.3, "motion": "still | quiet | springy", "faces": "hermes | toys | marks | none", "icons": "hermes | line", "paper": "plain | dots | grid | lines | grain | wash"
}

Colors, per mode, all #hex. Needed: ground (the page), ink (text), accent (the one color). Optional: panel (sidebar), card, lift (menus and dialogs), mine and onMine (your message and its text), theirs (a reply), asked (approval and question cards), inset (a well inside a card), field, knob (the raised part of a switch), soft (quiet text), link, toggle, focus, good, warn, bad. Measure them from the reference; do not guess. accent "bot" means the accent is the color of whichever bot is in front.
Dark is not light turned over. Decide what the same thing looks like at night: which color becomes the ground, whether the accent glows or dims.
type.size is the app: rows, buttons, labels. type.reading is the chat, and may be a pixel or two larger. type.title is for names and headings only. Fonts are names from Bunny Fonts, which carries the Google Fonts catalog, or "system", "system-serif", "system-mono", "system-rounded". If the reference's own typeface is not there, pick the nearest that is and say so.
shape.edge is how strong hairlines are, as a share of the ink: 0 none, 0.11 quiet, 1 solid ink. shape.line is their width in pixels. Corners: radius for cards and panels, bubble for messages. sheets false lays side panels flush instead of floating.
chat.mine "rule" sets your words as a headed line with a bar beside it, like a script; "plain" has no container at all.
shape.depth "paper" is one sheet of ground lying on panel, and every button, field and card on it wears the same thin edge and small shadow. It wants panel a shade off ground, a low edge, and replies "plain". "raised" is thicker, like moulded keys; "hard" is a printed offset; "glow" is light.
faces "toys" draws the bots as pixel characters; "marks" as signs of up to nine small squares, which take turns while a bot works, and signs each reply with the mark and the name; "none" leaves them out.
icons "line" redraws Hermes' pixel icons as thin even strokes. Use it unless the look is meant to be pixeled or heavy.

What separates a finished skin from a colored one, in this order:
1. Spend little. One accent, on small live things only. If the reference is colorful, choose the one place its color goes and keep the rest neutral.
2. Rank with strength, not size: one text size, two weights at most 100 to 200 apart, quieter grays for what matters less.
3. Let corners step down: bubble the largest, radius for cards, and never a hard line where a shade would do. edge above 0.15 is a statement.
4. The ground and the panel differ by two or three percent, no more. In the dark, cards are lighter than the ground.
5. Take the reference's proportions and restraint, not its motifs. A skin is worked in for hours.

"css" may hold extra rules, under 6000 characters, only for what nothing above can say. Prefer leaving it out. Write these names for the parts, not selectors of your own, so the skin survives a Hermes update: $SIDE sidebar, $MAIN chat pane, $TOOL panels beside the chat, $MINE your message, $THEIRS a reply, $CODE a code block, $TABLE a table, $BOX the message box, $BOT a row in the bot list, $TITLE the name on top, $MENU and $ITEM menus, $FIELD inputs. It is filtered: no imports, no remote addresses, no fonts, no words through content, no rule for html, body or everything at once. It cannot reach approval cards, and rests while one is on screen, so the skin has to stand without it.
