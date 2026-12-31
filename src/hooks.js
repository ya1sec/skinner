// Where things are in Hermes' markup. This is the file to open when Hermes changes: the two stylesheets
// (classic.css, redesign.css) write $SIDE, $MAIN and so on, and the names are filled in from here.
// `node dev/hooks.mjs <hermes checkout>` says which names Hermes no longer has.
export const HOOKS = {
  // zones of the window; group ids are generated, so they are found by what they hold
  SIDE: `[data-tree-group]:has([data-tree-tab='sessions'])`,
  // the chat's pane; the redesign lays its header out well by itself, so there only the values and $PANE apply
  MAIN: `[data-tree-group]:not([data-shell] *):has([data-chat-surface], [data-tree-tab='workspace'])`,
  PANE: `[data-tree-group]:has([data-chat-surface], [data-tree-tab='workspace'])`,
  // everything beside the chat: an open file, Files, Terminal, Scheduled jobs, Review
  TOOL: `[data-tree-group]:is([data-zone-header], :has(aside[aria-label='Right sidebar'])):not([data-pane-host], [data-composer-owner]):not(:has([data-tree-tab='sessions'], [data-chat-surface], [data-tree-tab='workspace']))`,
  MENU: `:is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='select-content'])`,
  ITEM: `:is([data-slot='dropdown-menu-item'], [data-slot='dropdown-menu-sub-trigger'], [data-slot='dropdown-menu-checkbox-item'], [data-slot='dropdown-menu-radio-item'], [data-slot='context-menu-item'], [data-slot='context-menu-checkbox-item'], [data-slot='context-menu-sub-trigger'], [data-slot='select-item'])`,
  // Settings and Capabilities
  AREA: `:is([data-overlay-surface] section, [data-slot='dialog-content'], section[class*='bg-(--ui-chat-surface-background)'])`,
  LINE: `[class~='@container']:has(> [class~='grid'][class~='py-3'])`,
  NEXT: `:is([class~='@container'], [class~='scroll-mt-6'])`, // :has() can't hold another :has(), so neighbours are matched loosely
  ROW: `:is([class~='@container']:has(> [class~='grid'][class~='py-3']):not([class~='scroll-mt-6'] > *), [class~='scroll-mt-6']:has(> [class~='@container']))`,
  FIELD: `:is([data-slot='input'], [data-slot='textarea'], [data-slot='select-trigger'], [data-slot='searchable-select-trigger'])`,
  PICK: `button[aria-haspopup]:not([data-slot='select-trigger'], [data-size^='icon'], [data-variant='default'])`,
  SEG: `aside div[class~='h-7'][class~='justify-end'] > button[class*='text-[0.625rem]']`,
  PAGE: `section[class*='bg-(--ui-chat-surface-background)']`,
  // the chat
  MINE: `[data-slot='aui_user-message-root'] .composer-human-message`,
  THEIRS: `[data-slot='aui_assistant-message-content'] .aui-md`,
  CODE: `[data-slot='code-card']`,
  TABLE: `:is([data-slot='aui-md-table'], .aui-md-table)`,
  BOX: `[data-slot='composer-surface']`,
  BOT: `[data-roster-key]`,
  WORK: `:is([data-slot='aui_response-loading'], [data-slot='aui_turn-activity'][data-state='active'])`,
  TITLE: `[data-tree-group]:has([data-chat-surface], [data-tree-tab='workspace']) [data-zone-tabstrip] [data-slot='pane-tab']`
}
export const fill = (css) => css.replace(/\$([A-Z]+)\b/g, (all, k) => HOOKS[k] ?? all)
