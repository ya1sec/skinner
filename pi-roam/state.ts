// What this window alone knows: the skin on the bench, the one just put on and not kept yet, and the mode it is shown
// in. Nothing here is saved: a reload is always back at what the person chose for good.

import type { JsonValue } from "@earendil-works/pi-roam/v1";
import { plugin } from "@earendil-works/pi-roam/v1/web";
import type { Doing } from "./contract.ts";
import type { Mode } from "./engine/recipe.js";

/** The maker of the plugin's names on the page. */
export const skinnerWeb = plugin("ya1sec.skinner");

/** The skin the panel shows: its recipe with what is being dragged, and whether the app wears it meanwhile. */
export const Bench = skinnerWeb.pageSlot<{ readonly recipe: JsonValue; readonly on: boolean } | null>("bench", {
	initial: null,
});

/** The skin put on and not kept yet: "Keep it?" shows, and without an answer it comes off again. */
export const Asking = skinnerWeb.pageSlot<{ readonly skin: string; readonly name: string } | null>("asking", {
	initial: null,
});

/** The mode the panel shows a skin in, over the person's own choice while it is open. */
export const Shown = skinnerWeb.pageSlot<Mode | null>("shown", { initial: null });

/** Whether the app wears what is on the bench. Kept from skin to skin for the page's life. */
export const TryingOn = skinnerWeb.pageSlot<boolean>("trying-on", { initial: true });

/** What the panel last asked the agent about a skin (one per skin), so it can say what came of it and ask again. */
export type Asked = {
	readonly doing: Doing;
	readonly words: string;
	readonly points: readonly string[];
	readonly pictures: readonly string[];
	/** The version and how many references there were then. */
	readonly version: number;
	readonly found: number;
	/** Whether the agent was seen at work since. */
	readonly begun: boolean;
};
export const LastAsked = skinnerWeb.pageSlot<Asked | null>("last-asked", { initial: null });
