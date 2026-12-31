<p align="center"><img src="docs/logo.png" width="380" alt="Skinner's logo: a chrome monitor with pink hair, winged headphones and a winking face on its screen"></p>

# Skinner

Skin your own Hermes, from inside Hermes. Bring something you like: pictures, links, or a few words. Your own agent finds
what makes it itself, and Skinner turns that into a look for the whole desktop app, light and dark. Say what is off, or
move a control, until you like it. Then turn it on.

![Skinner's page: four pictures, the skin made from them, and a preview of the whole app wearing it](docs/studio.jpg)

The way it works, and most of what your agent reads to do it, comes from
[ibelick's skills](https://github.com/ibelick/skills) for design. See [Credits](#credits).

## Examples

The same chat in every one: a mechanical pigeon whose left wing sticks. The first two are Hermes itself, wearing a skin.

### Semaphore

White sheets, one hairline, and small signs for the agents. Made in Skinner from four screenshots, the words "This calm."
and one correction. The recipe is in [`examples/semaphore.json`](examples/semaphore.json), so you can open it and change it.

![Hermes wearing Semaphore, in light](docs/examples/semaphore-light.jpg)

![Hermes wearing Semaphore, in dark](docs/examples/semaphore-dark.jpg)

### Toybox

A quiet gray messenger with toys living in it, where the only color is whoever is speaking. Made by hand before Skinner,
which grew out of it, so there is no recipe for it here. The toys and the color that follows the speaker are: ask for them,
or set Bot faces to "Pixel toys" and Accent to "Each bot's own".

![Hermes wearing Toybox, in light](docs/examples/toybox-light.jpg)

![Hermes wearing Toybox, in dark](docs/examples/toybox-dark.jpg)

### You can run wild

<table>
<tr><td width="50%"><img src="docs/examples/mockup-tower.jpg" alt="Messages stacked in glowing blue, green and red strokes"><br><b>Tower</b></td>
<td width="50%"><img src="docs/examples/mockup-drafting.jpg" alt="An early drafting screen, with the pigeon as a technical drawing"><br><b>Drawing office</b></td></tr>
<tr><td width="50%"><img src="docs/examples/mockup-one-line.jpg" alt="Every frame in the window is one glowing line that ends in a figure"><br><b>One line</b></td>
<td width="50%"><img src="docs/examples/mockup-inkblot.jpg" alt="Cream paper, typewriter letters, stamps, and the pigeon as an inkblot made of characters"><br><b>Inkblot</b></td></tr>
</table>

## Install

You need the Hermes desktop app, 0.23 or 1.1.2; both of its layouts work. Nothing else has to be installed. With Node 18
or newer and Chrome, your agent can also measure the references and photograph its own work before you see it.

```bash
hermes plugins install ya1sec/skinner --enable
```

Hermes keeps the page half of a plugin off until you say so:

- **1.x**: Hermes Market, Installed, the switch on Skinner.
- **0.23**: Capabilities, Plugins, Filters, Installed, Skinner, the switch named Desktop.

Skinner is then in the sidebar.

**If your Hermes runs on another machine**, run the command there, and on the computer with the app put
`desktop/plugin.js` at `~/.hermes/desktop-plugins/skinner/plugin.js`. The two halves only talk through Hermes itself.
The first step is optional: without the skills Skinner's page still works, because each message carries what the agent needs.
Only asking for a skin in an ordinary chat needs them.

**Update and remove** with `hermes plugins update skinner` and `hermes plugins remove skinner`. If you put the file on
another computer by hand, replace or delete it by hand too.

## Make a skin

1. **Start.** Drop pictures, paste links, or describe it. Or open a skin someone gave you: [`examples/semaphore.json`](examples/semaphore.json) is one.
2. **References.** With only words, your agent looks for references and shows them. Keep the ones you mean.
3. **Look.** The preview is the real app in ten states or more, including the ones you rarely see: approval, question, error.
4. **Refine.** Say what is off, or click the part in the preview and say it there. Colors, type, shape and chat also
   have direct controls. Every change is a version you can go back to.
5. **Enable.** The app changes, and changes back after 20 seconds unless you keep it.

The box you write in also names the model that does the work. It is your agent's usual one until you pick another, on the
first page or later. A pick is for that skin only and never changes your default.

You can also ask for a skin in any chat. When the agent has one, Hermes offers to open it in Skinner.

The menu on a skin saves it as a recipe (a small JSON file) or as a plugin that works without Skinner.

## The way back

A skin can never lock you out. If one goes wrong, press **Cmd Option Shift L** (Ctrl Alt Shift L), or pick "Skinner: go
back to the look from before" in the command palette, or choose any other theme in Settings. Turning Skinner off or
removing it returns the look you had; saved skins stay in the app and are there again if you reinstall.

## Good to know

- A skin is worn by all your agents, and comes off all of them. Light or dark stays each agent's own choice, as in Hermes.
- Hermes enables plugins per agent. The skills belong to the agent you installed for; Skinner works with any of them.
- Seventeen skills add seventeen lines to that agent's prompt.
- What leaves your computer: your words and pictures go to your agent, as in any chat. Fonts load from fonts.bunny.net,
  and reference pictures from the pages they were found on. Nothing else, and nothing to us.
- A recipe cannot run code or load anything else from the web. Its extra CSS cannot reach an approval card, and is off while
  one is on screen. The command on it is always in your computer's own font, on a color it can be read on.
- A skin saved as a plugin is a program, like any plugin. If you do not know who made it, open the file in Skinner instead of
  installing it: Skinner reads only the recipe inside.

## Work on it

There are no dependencies. `src/` is the source; `node build.mjs` turns it into the files Hermes and the agent use.

```bash
node build.mjs
node --test test/skinner.test.mjs
```

[Contributing](CONTRIBUTING.md) says what a pull request needs, [How it works](docs/how-it-works.md) explains the parts, and
[Security](SECURITY.md) is the way to report a hole in private. If a skin looks wrong somewhere,
[open an issue](https://github.com/ya1sec/skinner/issues/new/choose).

## Credits

**Skinner stands on the work of Julien Thibeaut, [@ibelick](https://github.com/ibelick).** Finding references, extracting the
taste in them and refining it by eye is his method, from his collection [ibelick/skills](https://github.com/ibelick/skills).
All sixteen of his skills are in here, under his MIT license:

| Skills | |
| --- | --- |
| `find-references`, `extract-taste`, `refine-taste` | Forked. His ideas and scripts, with the instructions rewritten so they end in a Hermes skin. Each says so at the top. |
| `baseline-ui`, `component-canvas`, `create-canvas`, `create-design-md`, `device-frames`, `filming-software`, `fixing-accessibility`, `fixing-metadata`, `fixing-motion-performance`, `improve-ui`, `photographing-software`, `session-reels`, `ui-skills-root` | His, unchanged. A test compares every file. |
| `skinner` | Ours. It ties the others together. |

If you design anything else with an agent, get the originals: `npx skills add ibelick/skills`, or read them at
[ibelick.com/skills](https://ibelick.com/skills). He has no part in Skinner, so what is wrong with the forks is on us.

**[Hermes](https://github.com/NousResearch/hermes-agent)** is by Nous Research, MIT. The preview shows sample screens kept from
it, with invented conversations. The girl in the logo is drawn after the one in their artwork. Skinner is a community
plugin; they did not make it and do not endorse it.

**[dusk.bot](https://dusk.bot)** is where the look of Toybox started. None of its code is in here.

**[Lucide](https://lucide.dev)** drew the line icons, ISC. Fonts come from [Bunny Fonts](https://fonts.bunny.net) and are not included.

## License

[MIT](LICENSE), © 2026 ya1sec. [NOTICE](NOTICE.md) lists the work of others in here, with versions, changes and licenses.
