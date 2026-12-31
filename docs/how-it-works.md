# How it works

This is about the plugin for Hermes. The one for Pi Roam reads the same recipes with an engine of its own:
[its README](../pi-roam/README.md) says how.

```
something you like  ->  your agent  ->  recipe (data)  ->  engine  ->  a Hermes theme
```

**The recipe** is one small JSON object: colors, type, shape, chat, and a few rules in words. It says how a skin looks and
nothing about Hermes. [`src/reference.md`](../src/reference.md) explains every field; the same text goes to the agent.
Only `colors.light` or `colors.dark` with a `ground` and an `ink` is required. Everything else is worked out.

**The engine** knows Hermes and has no taste. It turns a recipe into a theme: variables and one stylesheet. Because the
two are apart, a Hermes update is repaired once, here, and every skin made so far follows.

| File in `src/` | What it does |
| --- | --- |
| `recipe.js` | Checks every field, works out the colors left open, and corrects text until it can be read |
| `engine.js` | Recipe to variables and rules |
| `hooks.js` | Names for the parts of Hermes (`$SIDE`, `$MINE`, `$BOX`), and the selectors behind them |
| `classic.css`, `classic-pages.css`, `classic-controls.css` | The layout of 0.23, which 1.x still offers |
| `redesign.css` | The layout of 1.x |
| `paper.css` | Skins whose depth is `paper`: white sheets, one hairline, almost no shadow |
| `icons.json` | Line icons for skins that ask for them. `dev/icons.mjs` matches them to Hermes' own set |
| `faces.js`, `front.js`, `toys.css`, `marks.css` | Agents drawn as characters or as small signs, and the color of whichever agent is in front |
| `shelf.js`, `keeper.js` | Saved skins and versions; carrying the worn skin from agent to agent |
| `agent.js` | The conversation: sends prompts, reads `skinner` and `skinner-refs` blocks from answers, asks again once if one is broken |
| `model.js` | The model picker, which is Hermes' own menu. A pick is sent with the skin's chat (`session.create`) or switched in that chat alone (`config.set` with `--session`) |
| `studio.js`, `controls.js`, `preview.js`, `frame.js` | The page. The preview is kept markup of the app, its own stylesheets, and your skin on top |
| `wayback.js` | The 20 second return |
| `skin.js` | Writes a skin as a plugin of its own |

**What is not trusted.** Recipes come from agents, files and strangers. Colors must be hex, fonts must be names, numbers
are clamped. Extra CSS is parsed by the browser and rebuilt from the rules that are allowed: no imports, addresses, fonts
or `content` words, and no rule for the window itself. It is scoped so it cannot reach Skinner, the way back or approval
cards, and it is off while an approval card is on screen: a rule for something around the card could hide it or lie over it.
On the card itself the command is in the computer's own font, and a color the text cannot be read on is not taken. The
preview frame has no scripts.

**The agent's own check.** `skills/skinner/check.mjs recipe.json pictures` says what was corrected and what is hard to read,
and photographs every state in light and dark, so the agent sees its work before you do.

## When Hermes changes

1. `node dev/hooks.mjs <new checkout> [older checkout]` lists the names our stylesheets use that Hermes no longer has.
2. Find the new name in Hermes' source. Repair it in `hooks.js` first, in the stylesheets if it is only used there.
3. Start a separate copy and look: `dev/hermes.mts` runs one with its own home and a fake model, never yours. Then
   `node dev/tour.mjs --out shots/new --theme <a>,<b> chat approval settings` walks it through the states.
4. If the markup of a state changed, keep it again: `node dev/tour.mjs --save redesign chat approval`, then
   `node dev/pack-states.mjs`. Paths and names from your machine are taken out; a test checks.
5. `node build.mjs`, then `node --test test/skinner.test.mjs`.

`dev/diff.mjs` lays two sets of photographs over each other, taken before and after, to see that a change to the engine did
not move anything else. `dev/cost.mjs` measures a skin
against stock.

Two things learned the hard way: comments are stripped from the stylesheets at build, so they cost nothing; and 1.x styles
with heavy selectors, so `redesign.css` uses `:not(#_)` where it must win, rather than `!important`.
