---
name: skinner
description: 'Skin the Hermes desktop app: make it look however the person wants, from a picture, a link or a few words. Use when asked to theme, skin, restyle, recolor or redesign Hermes itself, to change how Hermes looks, or when a message says it comes from Skinner.'
---

# Skinner

Skinner is a page inside the Hermes desktop app where people make their own skin for it. They bring something they
like, you find what makes it itself and write that down as a **recipe**, and Skinner turns the recipe into every page,
menu, card and state of the app. They look, say what is off, and turn it on when they like it.

You never write or edit the app's files, its CSS or its config, and you never turn a skin on: that is their button.

## How your answers travel

Skinner reads fenced blocks out of what you write, so this works the same when you run on another machine:

- ` ```skinner ` with a recipe, or only the fields that change
- ` ```skinner-refs ` with references to choose from

One block per answer, after one or two plain sentences, and nothing after it. In a chat Skinner did not start, a whole
recipe works too: the app offers to open it in Skinner. Then tell them it is there, under **Skinner** in the sidebar.

## Which skill

| They have | Load |
| --- | --- |
| a wish, a word, a half-idea | `skinner:find-references` |
| pictures, links, things they kept | `skinner:extract-taste` |
| a skin that is not right yet | `skinner:refine-taste` |

If they only want one thing changed ("make it green"), skip straight to the last.

What each field means: `${HERMES_SKILL_DIR}/recipe.md`.

## What a skin has to survive

Hermes is these eleven states, in light and dark (ten before 1.0, which had no Agents page). A skin is finished when it holds in all of them:

| State | What is hard about it | Decided by |
| --- | --- | --- |
| Chat | your words and the reply must be told apart at a glance | `mine`, `theirs`, `chat`, `shape.bubble` |
| Long reply | headings, lists, a table, code and links in one column | `type`, `inset`, `link` |
| Working | it moves for minutes without nagging | `motion`, `accent` |
| Approval | a command wants to run: it must stop someone, and be read | `asked`, `shape.primary` |
| Question | choices, one of them marked | `asked`, quiet text on it |
| Error | wrong, not alarming | `bad` |
| Menu | small things floating over busy things | `lift`, `shape.depth`, `shape.edge` |
| File open | the chat is narrow, with panels beside it | `shape.sheets`, `space`, `type.size` |
| Settings | dense controls in rows | `shape.controls`, `shape.buttons`, `field`, `knob`, `toggle` |
| Agents | a page of faces and names, all equal | `faces`, `card`, `shape.edge` |
| New chat | almost empty: only the ground and one large word | `ground`, `paper`, `type.title` |

```
node ${HERMES_SKILL_DIR}/check.mjs recipe.json            corrections, and what is hard to read
node ${HERMES_SKILL_DIR}/check.mjs recipe.json pictures   also light.png and dark.png, every state
```

The pictures need Chrome and the Hermes desktop app on this machine. Without them the words still print, and the
person sees the pictures in Skinner. Say which of the two you had.

## If something is wrong with the look

A skin can never lock them out. **Go back** is on the bar that appears when a skin is turned on, in the command
palette as "Skinner: go back to the look from before", and on Cmd or Ctrl + Alt + Shift + L. Any other theme in
Settings, Appearance works too.

The other skills in this package are ibelick's, unchanged, for designing interfaces in general. They are not needed
to make a skin.
