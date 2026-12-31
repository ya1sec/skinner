# For agents working in this repository

Skinner turns something a person likes into a look for their agent app. This repository holds two plugins, one for Hermes and
one for Pi Roam. Neither is the main one: name both when you write about Skinner.

## Where things are

| Path | What it is |
| --- | --- |
| the top of the repository | The plugin for Hermes: `plugin.yaml`, `__init__.py`, `desktop/`, `skills/` |
| `src/` | Its source |
| `pi-roam/` | The plugin for Pi Roam, whole, with its own README and tests |
| `states/`, `src/states.json` | Kept screens of Hermes, for the preview |
| `examples/` | Recipes anyone can open |
| `dev/` | Tools for looking at the result. Nothing in the plugins uses them |

A **recipe** is a small JSON file that says how a skin looks. Both apps read the same ones.
[`src/reference.md`](src/reference.md) explains every field, [How it works](docs/how-it-works.md) explains the Hermes
plugin, and [`pi-roam/README.md`](pi-roam/README.md) the other.

## Build and test

For Hermes, with Node 20.11 or newer and nothing to install:

```bash
node build.mjs
node --test test/skinner.test.mjs
```

For Pi Roam, in `pi-roam/`, with Node 26.15.1 or newer:

```bash
npm install --ignore-scripts
npm run check
npm test
```

GitHub runs only the tests for Hermes, so run the ones for Pi Roam yourself when you touch that folder.

## Do not edit by hand

- `desktop/plugin.js`, `skills/skinner/check.mjs` and `skills/skinner/recipe.md`: `node build.mjs` writes them. Change
  `src/`, build, and commit both.
- `states/` and `src/states.json`: `dev/tour.mjs --save` and `dev/pack-states.mjs` write them.
- The thirteen unchanged skills from [ibelick/skills](https://github.com/ibelick/skills), listed in [NOTICE](NOTICE.md). A
  test compares every byte. `extract-taste`, `find-references` and `refine-taste` are our forks and may change.

## Keep it so

- `src/recipe.js` and `pi-roam/engine/recipe.js` are the same file, and so are `examples/semaphore.json` and
  `pi-roam/skins/semaphore.json`. Change both.
- No `package.json` at the top. Hermes would offer to install Node packages for it.
- No new dependencies.
- Everything in `src/` ends up in one file, so a name may be declared only once across it. The build stops if it is not.
- A recipe comes from a stranger. It must never run code, load anything but fonts, hide what the person is asked to allow,
  or keep them from getting their old look back. [Security](SECURITY.md) has the whole list. To let a recipe do more, open an
  issue first.
- A skin belongs to the person. An agent may make and change one, but only the person puts it on.

## Try it without touching anyone's app

Never test in the person's own Hermes or Pi. `dev/hermes.mts` starts a separate Hermes with its own home and a fake model;
the top of the file says how. `pi-roam --dir <empty folder> --port <free port>` starts a separate Pi.

If something looks different, look at it in light and in dark before you say it is done.

## Releases and pull requests

- `main` takes pull requests only. [Contributing](CONTRIBUTING.md) says what one needs.
- The version for Hermes is in `plugin.yaml`; build after you change it. The one for Pi Roam is in `pi-roam/package.json`,
  `pi-roam/plugin.json` and a heading in `pi-roam/CHANGELOG.md`.
- Pi Roam installs from the branch `pi-roam`, which is that folder and nothing else. After a change to it is merged, someone
  who may push runs `git subtree push --prefix pi-roam origin pi-roam` from `main`. Never commit to that branch directly.

## Words

Plain, short sentences in normal case. No emojis. Do not name or show private chats, paths or names from anyone's computer
in code, tests or pictures.
