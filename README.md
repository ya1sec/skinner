# Skinner

Skins for [Pi Roam](https://pi.dev): one small data file becomes a light and dark look for the whole app. It shares its
skins' format with [Skinner for Hermes](https://github.com/ya1sec/skinner), which lives in the same repository.

![Pi Roam wearing Semaphore, in light and in dark](docs/semaphore.jpg)

## Use it

1. On the Plugins page pick Add plugin and paste `git:github.com/ya1sec/skinner@pi-roam`, or in a terminal
   `pi-roam plugin install git:github.com/ya1sec/skinner@pi-roam`. To work on it, install this folder instead.
2. In a session, open the + menu beside the chat and pick Skins. Or run "Make or change a skin" from the command menu.

Installing alone changes nothing. The panel is also in Preferences under Skins, where it does everything but talk to an
agent, and the skin you wear can be picked in Preferences under Appearance.

## Make a skin

![The editor beside a chat, changing a skin called Harbor](docs/editor.jpg)

Say what it should feel like, paste a link, or drop up to eight pictures. The agent in that session looks for
references, you keep the ones that feel right, and it makes a skin from them. From pictures you get a first draft from
their colors at once.

Then change it, by words or by hand:

- **Point** at a part of the app and say what is off about it.
- **By hand**: colors for light and dark, fonts, sizes, corners, lines, depth, buttons, tabs, chat, paper, signs. A color you
  do not set is worked out from the others and says "auto".
- **Fonts**: any family on Bunny Fonts, by its name.
- **Made for**: light and dark, or one of them alone. A dark only skin stays dark whatever your theme is, and your theme
  is back when you take it off.
- **Versions**: every change is one. Step back and forward, or pick one from the list.
- **Hard to read**: the panel says so when text misses its contrast.

The app itself is the preview, in your window only, while the panel is open. "Wear it" asks if you want to keep it, and
goes back by itself after 20 seconds without an answer. "Take the skin off" in the command menu works even when you
cannot see a thing.

**Share it**: save a skin as a recipe, which Skinner opens here and in Hermes, or as a small plugin that needs no Skinner.

## The skin in the box

**Semaphore**: white sheets, one hairline, and small signs. Each project has its own sign, a session that is working
shows a moving one, and every answer is signed. Taking it off leaves nothing behind.

![A question from the agent](docs/semaphore-question.jpg)

## How it works

- `skins/*.json` is the taste: colors, type, shape, motion. It knows nothing about Roam.
- `engine/` knows Roam and has no taste. `tokens.ts` says the app's design properties, `parts.ts` and `choices.ts` handle
  what those don't reach: the rail, tabs, cards, the message box, the signs.
- `panel/` is the editor. `worker.ts` gives the session's agents four tools: read the guide, read the open skin, save a
  version, offer references. None of them can put a skin on.
- `store.ts` keeps skins, versions and references in your Pi's own database.
- `worn.tsx` puts the result on the page as constructed stylesheets. `remembered.ts` keeps a copy in the browser so the
  next page starts in the skin instead of flashing Roam's own look first.

Quiet text and code colors are moved until they reach 4.5:1 on what they are set on. Forced colors get the plain colors
only, and reduced motion stops the signs.

The parts are found by Roam's `data-*` attributes and the readable half of its class names. Those are not a promise Roam
makes, so an update can undo a part of a skin. The colors and type would stay.

### Who sees what

- Your skins are yours. Nobody else on your Pi can read, copy or change them.
- The agents of a session can read and change the skins you opened beside that session, and no others. That includes the
  pictures you put in. Anyone who can write to those agents can ask them about it.
- Your Pi, not your browser, fetches fonts from fonts.bunny.net and the pictures agents offer as references. It keeps
  them on disk, takes only https and real picture or font files, and never an address inside your own network.
- A recipe can carry CSS of its own. It is rebuilt from what is allowed: no addresses, no words, nothing that hides the
  app. It does not reach the panel, and it is off while the agent waits for your answer. Where it
  differs from the skin's own rules it wins, without `!important`.

### One recipe, two apps

The data file is the format of [Skinner for Hermes](https://github.com/ya1sec/skinner), and `engine/recipe.js` is its
`src/recipe.js`, unchanged; a test compares them. Two of its fields have no place in Roam and are kept but not shown: the icon set, and an accent
that is each bot's own. One is only known here: `"only": "dark"` (or `"light"`) under `colors`, for a skin with one
mode, read by `engine/modes.ts`. Hermes leaves it out and shows both.

## Develop

```sh
npm install --ignore-scripts
npm run check
npm test
```

## Credits

Inter, by Rasmus Andersson and the Inter Project Authors, under the [SIL Open Font License](fonts/Inter-OFL.txt).
Everything else is under the MIT license.
