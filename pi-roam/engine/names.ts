// How a rule finds a part of the app: the readable half of its class name, never the hash beside it.

/** An Elanor part (`button-module_root__cm-Mn`). */
export const E = (name: string): string => `[class*="${name}__"]`;
/** A part of one of Roam's plugins (`chord_1a2b3c4d_coding_main`): it may be the last word of the class or not. */
export const P = (name: string): string => `:is([class$="_${name}"], [class*="_${name} "])`;
