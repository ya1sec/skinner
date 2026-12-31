<p align="center"><img src="docs/logo.png" width="380" alt="Skinner's logo: a pink portable monitor with chrome wings and horns, winking, with two small fangs"></p>

# Skinner

Skin your own agent app, from inside it: **Hermes** or **Pi Roam**. Bring something you like: pictures, links, or a few
words. Your own agent finds what makes it itself, and Skinner turns that into a look for the whole app, light and dark. Say
what is off, or move a control, until you like it. Then put it on.

<table>
<tr><td width="50%"><img src="docs/studio.jpg" alt="Skinner's page in Hermes: four pictures, the skin made from them, and a preview of the whole app wearing it"><br><b>In Hermes</b>, a page of its own</td>
<td width="50%"><img src="docs/studio-pi.jpg" alt="Skinner's panel in Pi Roam beside a chat, changing a skin called Harbor"><br><b>In Pi Roam</b>, a panel beside the chat</td></tr>
</table>

The two are separate plugins that share one kind of skin: a small recipe, saved in one, opens in the other.

The way it works, and in Hermes most of what your agent reads to do it, comes from
[ibelick's skills](https://github.com/ibelick/skills) for design. See [Credits](#credits).

## Examples

The same chat in every one: a mechanical pigeon whose left wing sticks. The first two skins are worn by the apps
themselves.

### Semaphore

White sheets, one hairline, and small signs for the agents. Made in Skinner from four screenshots, the words "This calm."
and one correction. The recipe is in [`examples/semaphore.json`](examples/semaphore.json), so you can open it and change it.
Both apps wear the same file.

<table>
<tr><td width="50%"><img src="docs/examples/semaphore-light.jpg" alt="Hermes wearing Semaphore, in light"></td>
<td width="50%"><img src="docs/examples/semaphore-dark.jpg" alt="Hermes wearing Semaphore, in dark"></td></tr>
<tr><td colspan="2"><b>Hermes</b></td></tr>
<tr><td width="50%"><img src="docs/examples/semaphore-pi-light.jpg" alt="Pi Roam wearing Semaphore, in light"></td>
<td width="50%"><img src="docs/examples/semaphore-pi-dark.jpg" alt="Pi Roam wearing Semaphore, in dark"></td></tr>
<tr><td colspan="2"><b>Pi Roam</b></td></tr>
</table>

### Toybox

A quiet gray messenger with toys living in it, where the only color is whoever is speaking. Made by hand for Hermes before
Skinner, which grew out of it, so there is no recipe for it here. The toys and the color that follows the speaker are: ask
for them, or set Bot faces to "Pixel toys" and Accent to "Each bot's own".

<table>
<tr><td width="50%"><img src="docs/examples/toybox-light.jpg" alt="Hermes wearing Toybox, in light"></td>
<td width="50%"><img src="docs/examples/toybox-dark.jpg" alt="Hermes wearing Toybox, in dark"></td></tr>
</table>

### You can run wild

<table>
<tr><td width="50%"><img src="docs/examples/mockup-tower.jpg" alt="Messages stacked in glowing blue, green and red strokes"><br><b>Tower</b></td>
<td width="50%"><img src="docs/examples/mockup-drafting.jpg" alt="An early drafting screen, with the pigeon as a technical drawing"><br><b>Drawing office</b></td></tr>
<tr><td width="50%"><img src="docs/examples/mockup-one-line.jpg" alt="Every frame in the window is one glowing line that ends in a figure"><br><b>One line</b></td>
<td width="50%"><img src="docs/examples/mockup-inkblot.jpg" alt="Cream paper, typewriter letters, stamps, and the pigeon as an inkblot made of characters"><br><b>Inkblot</b></td></tr>
</table>

## Install

### Hermes

You need the desktop app, 0.23 or 1.1.2; both of its layouts work. Nothing else has to be installed. With Node 18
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

### Pi Roam

You need Pi Roam 1.12 or newer. On the Plugins page pick **Add plugin** and paste this address:

```
git:github.com/ya1sec/skinner@pi-roam
```

Or in a terminal: `pi-roam plugin install git:github.com/ya1sec/skinner@pi-roam`. Either way it shows what it found and asks first.

Skinner is then in the + menu beside a chat, as Skins, and in Preferences. Installing alone changes nothing about how the
app looks. [Its own page](pi-roam/README.md) says more.

**Update and remove** it on the Plugins page, or with `pi-roam plugin update` and `pi-roam plugin remove` and the same address.

## Make a skin

1. **Start.** Drop pictures, paste links, or describe it. Or open a skin someone gave you: [`examples/semaphore.json`](examples/semaphore.json) is one.
2. **References.** With only words, your agent looks for references and shows them. Keep the ones you mean.
3. **Look.** In Hermes the preview is the real app in ten states or more, including the ones you rarely see: approval,
   question, error. In Pi Roam the app around the panel is the preview, in your window only.
4. **Refine.** Say what is off, or point at the part and say it there. Colors, type, shape and chat also have direct
   controls. Every change is a version you can go back to.
5. **Put it on.** The app changes, and changes back after 20 seconds unless you keep it.

The menu on a skin saves it as a recipe (a small JSON file), which opens in either app, or as a plugin that works without
Skinner in the app it was made in.

In Pi Roam, the agents of the chat beside the panel do the work. In Hermes, the box you write in also names the model that
does it. It is your agent's usual one until you pick another, on the first page or later. A pick is for that skin only and
never changes your default. You can also ask for a skin in any Hermes chat; when the agent has one, Hermes offers to open it
in Skinner.

## The way back

A skin can never lock you out. Whatever you put on comes off by itself after 20 seconds unless you keep it, and later:

- **Hermes**: press **Cmd Option Shift L** (Ctrl Alt Shift L), or pick "Skinner: go back to the look from before" in the
  command palette, or choose any other theme in Settings.
- **Pi Roam**: pick "Take the skin off" in the command menu.

Turning Skinner off or removing it returns the look you had. In Hermes, saved skins stay in the app and are there again if
you reinstall.

## Good to know

In both:

- What leaves your computer: your words and pictures go to your agent, as in any chat. Fonts load from fonts.bunny.net,
  and reference pictures from the pages they were found on. Nothing else, and nothing to us.
- A recipe cannot run code or load anything else from the web. Its extra CSS is off while the agent waits for your answer,
  so it cannot hide what you are agreeing to.
- A skin saved as a plugin is a program, like any plugin. If you do not know who made it, ask for the recipe instead.

In Hermes:

- A skin is worn by all your agents, and comes off all of them. Light or dark stays each agent's own choice, as in Hermes.
- Hermes enables plugins per agent. The skills belong to the agent you installed for; Skinner works with any of them.
- Seventeen skills add seventeen lines to that agent's prompt.
- The command on an approval card is always in your computer's own font, on a color it can be read on.
- To see what is in a skin saved as a plugin, open the file in Skinner instead of installing it: Skinner reads only the
  recipe inside.

In Pi Roam:

- Your skins are yours. Nobody else on your Pi can read, copy or change them, but the agents of a chat can read and change the
  ones you opened beside it.
- A skin can be made for dark or light alone. Hermes shows both all the same.

## Work on it

The plugin for Hermes is the repository itself, and the one for Pi Roam is the folder [`pi-roam/`](pi-roam). They share the
recipe and the code that reads it.

For Hermes there are no dependencies. `src/` is the source; `node build.mjs` turns it into the files Hermes and the agent use.

```bash
node build.mjs
node --test test/skinner.test.mjs
```

For Pi Roam, in `pi-roam/`:

```bash
npm install --ignore-scripts
npm run check
npm test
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
it, with invented conversations. **[Pi Roam](https://pi.dev)** is by Earendil Works. Skinner is a community plugin for both;
their makers did not make it and do not endorse it.

**[dusk.bot](https://dusk.bot)** is where the look of Toybox started. None of its code is in here.

**[Lucide](https://lucide.dev)** drew the line icons, ISC. Fonts come from [Bunny Fonts](https://fonts.bunny.net) and are not included.

## License

[MIT](LICENSE), © 2026 ya1sec. [NOTICE](NOTICE.md) lists the work of others in here, with versions, changes and licenses.
