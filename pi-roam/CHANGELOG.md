## [0.3.0]

### Added

- A skin can be made for the dark or the light alone. The app stays in that mode while you wear it, from the first
  frame on, and goes back to your theme after. In the panel: Color, "Made for". In a recipe: `"only": "dark"` under
  `colors`.

### Fixed

- A skin's own CSS now wins over the skin's other rules without `!important`, and the agents' guide says so.
- With forced colors on, a skin's own CSS is left out like the rest of its drawing.

## [0.2.0]

### Added

- Skins, a panel beside the chat and in Preferences: make, change, copy, wear, save and delete your own skins.
- Tools for the session's agents: they find references, make a skin from the ones you keep, and change the one you have
  open. Only you can put one on.
- Start from words, links or pictures. Pictures give a first draft from their colors at once.
- Every field of a recipe can be changed by hand, with versions, a live preview and light and dark.
- Point at a part of the app to say what is off about it.
- Fonts from Bunny Fonts, fetched and kept by your Pi.
- "Keep it?" after putting a skin on, which goes back by itself after 20 seconds, and the command "Take the skin off".
- Save a skin as a recipe or as a plugin of its own. Open recipes from here and from Skinner for Hermes.

### Changed

- The engine draws every choice a recipe can make, not only Semaphore's.

## [0.1.0]

### Added

- Semaphore, the first skin, in light and dark.
- A Skin choice under Appearance in Preferences, and the command "Change skin".
