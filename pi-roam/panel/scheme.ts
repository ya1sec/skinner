// Light or dark, as the page is drawn right now.

import { useSyncExternalStore } from "react";
import type { Mode } from "../engine/recipe.js";

const NIGHT = "(prefers-color-scheme: dark)";

function listen(changed: () => void): () => void {
	const root = new MutationObserver(changed);
	root.observe(document.documentElement, { attributes: true, attributeFilter: ["data-color-scheme"] });
	const night = matchMedia(NIGHT);
	night.addEventListener("change", changed);
	return () => {
		root.disconnect();
		night.removeEventListener("change", changed);
	};
}

function read(): Mode {
	const said = document.documentElement.dataset.colorScheme;
	return said === "light" || said === "dark" ? said : matchMedia(NIGHT).matches ? "dark" : "light";
}

export function useScheme(): Mode {
	return useSyncExternalStore(listen, read);
}
