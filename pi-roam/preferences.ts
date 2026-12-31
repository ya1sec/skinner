// Which skin a person wears. Theirs alone, on every device: others on the same Pi keep their own look.

import { str } from "@earendil-works/pi-roam/v1";
import { skinnerPlugin } from "./plugin.ts";

/** `off`, a skin in the box by its name, or one of the person's own by its id. */
export const Skin = skinnerPlugin.preference<string>("skin", {
	version: 2,
	schema: str({ min: 1, max: 80 }),
	default: "off",
	// Version 1 knew the box alone, by the same names.
	migrate: (old) => (typeof old === "string" ? old : "off"),
});
