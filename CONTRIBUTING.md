# Contributing

Thank you for wanting to help. For a small fix, open a pull request. For anything bigger, open an issue first, so you do not
build something that will not go in.

## Work on it

This page is about the plugin for Hermes. The one for Pi Roam is in [`pi-roam/`](pi-roam), and its
[README](pi-roam/README.md) says how to check and test it. `src/recipe.js` and `examples/semaphore.json` have a copy there:
change both, or a test fails.

Pi Roam installs from the branch `pi-roam`, which holds that folder and nothing else. After a change to it is merged, put
the folder as it is on `main` on top of that branch, with the version in the message:

```bash
git fetch origin
git push origin "$(git commit-tree origin/main:pi-roam -p origin/pi-roam -m 'Skinner for Pi Roam 0.3.0')":refs/heads/pi-roam
```

There is no `package.json` at the top on purpose: Hermes would offer to install Node packages for it.

There are no dependencies. You need Node 20.11 or newer.

```bash
node build.mjs
node --test test/skinner.test.mjs
```

`src/` is the source. `node build.mjs` turns it into `desktop/plugin.js` and two files in `skills/skinner/`: `check.mjs` and
`recipe.md`. Never edit those three by hand. [How it works](docs/how-it-works.md) explains the parts, and what to do when
Hermes changes.

To see your change, copy `desktop/plugin.js` to `~/.hermes/desktop-plugins/skinner/plugin.js`, or run a separate Hermes
with `dev/hermes.mts` so your own stays as it is.

## Pull requests

- One change per pull request.
- Run the build and commit what it writes. The tests fail if you forget.
- If something looks different, add a picture from before and after, in light and in dark.
- Add a test when you fix a bug that a test can catch.
- No new dependencies.
- Bring only code, pictures and fonts you may share. If they are not yours, say whose they are in [NOTICE](NOTICE.md).
- An agent may write it with you; [AGENTS.md](AGENTS.md) is for it. Read it and try it yourself before you send it.
- Do not change the thirteen skills copied from [ibelick/skills](https://github.com/ibelick/skills). Send those fixes to him.

Recipes come from strangers, so what a recipe may do is kept small on purpose. If your change lets one do more, open an
issue about that first.

What you send in is shared under the [MIT license](LICENSE) of this repository.

## Problems and ideas

If a skin looks wrong somewhere, [open an issue](https://github.com/ya1sec/skinner/issues/new/choose) with the
app you use and its version, in Hermes also the layout, and the recipe, saved from the menu on the skin. Found a way to misuse Skinner? Report it
[in private](SECURITY.md) instead.

Be kind to each other. Comments that are not will be removed.
