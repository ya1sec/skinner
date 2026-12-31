// Wearing a skin. The person's choice is a preference; this window may show something else for a while: the skin on the
// panel's bench, or one just put on that waits for "Keep it?". Neither is ever saved from here but by that answer.

import {
	type Command,
	useAction,
	useCommand,
	useHeld,
	useMessages,
	usePageSlot,
} from "@earendil-works/pi-roam/v1/web";
import {
	PreferenceChoice,
	type PreferenceControlProps,
	usePreference,
} from "@earendil-works/pi-roam/v1/web/preferences";
import { MyPreferences, readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { MySkins, SkinBook, type SkinId } from "./contract.ts";
import { normalize, palette } from "./engine/modes.ts";
import type { Recipe } from "./engine/recipe.js";
import { useFaces } from "./faces.ts";
import { holdMode } from "./hold.ts";
import { askKeep } from "./keep.ts";
import { messages } from "./messages.ts";
import { skinnerPlugin } from "./plugin.ts";
import { Skin } from "./preferences.ts";
import { boxed, OFF, SKINS } from "./skins.ts";
import { Asking, Bench, Shown } from "./state.ts";
import { remember, takeOff, wear } from "./wearing.ts";

const SEARCH = [messages.message("skin"), messages.message("look"), messages.message("theme")];

/** Goes to the person's next skin, and from the last back to Roam's own look. */
export const NextSkin: Command = {
	id: skinnerPlugin.id("next"),
	title: messages.message("next"),
	searchTerms: SEARCH,
};

/** The way back that needs no eyes on the page: from the command menu, whatever a skin did to it. */
export const TakeOff: Command = {
	id: skinnerPlugin.id("take-off"),
	title: messages.message("takeOffCommand"),
	searchTerms: SEARCH,
};

const CURRENT = ["current"] as const;
const BOOK = ["book"] as const;
const SHELF = ["skins"] as const;

/** Any JSON as a whole recipe; none for what is not one. */
export function recipeFrom(json: unknown): Recipe | undefined {
	if (json === null || json === undefined) return undefined;
	try {
		return normalize(json).recipe;
	} catch {
		return undefined;
	}
}

/** The recipe `worn` names: in the box, the person's own at its shown version, `null` for none, `undefined` until known. */
function useRecipe(worn: string | undefined): Recipe | null | undefined {
	const own = worn === undefined || worn === OFF || boxed(worn) !== undefined ? undefined : (worn as SkinId);
	const book = useHeld(SkinBook, own === undefined ? undefined : { skin: own }, BOOK);
	const json = book.kind === "ready" ? book.held.data.book.recipe : undefined;
	const mine = useMemo(() => recipeFrom(json), [json]);
	if (worn === undefined) return undefined;
	if (own === undefined) return boxed(worn) ?? null;
	// Deleted, or another person's: nothing to wear. A lost connection keeps what is drawn.
	if (book.kind === "unavailable") return null;
	return book.kind === "ready" ? (mine ?? null) : undefined;
}

/**
 * Follows the person's choice for the page's life, and what the panel shows meanwhile. Until the choice is known, the
 * page keeps what the head script drew.
 */
export function SkinHold() {
	const { t } = useMessages(messages);
	const hold = useHeld(MyPreferences, { key: Skin.name }, CURRENT);
	const current = hold.kind === "ready" ? hold.held.data.current : undefined;
	const chosen = current === undefined ? undefined : readPreferenceValue(Skin, current);
	const [asking, setAsking] = usePageSlot(Asking);
	const [bench, setBench] = usePageSlot(Bench);
	const worn = useRecipe(asking?.skin ?? chosen);
	const onBench = useMemo(() => recipeFrom(bench?.recipe), [bench]);
	const shown = bench?.on === true && onBench !== undefined ? onBench : worn;
	const { files } = useFaces([shown ?? undefined, onBench]);
	// The skin that is worn, open in the panel as it is, is what the next page should start with too
	const asWorn = useMemo(() => JSON.stringify(onBench) === JSON.stringify(worn), [onBench, worn]);
	const settled = asking === null && (bench?.on !== true || asWorn);

	useLayoutEffect(() => {
		if (shown === undefined) return;
		const also = onBench === undefined ? [] : [onBench];
		if (shown === null) takeOff(files, also);
		else wear(shown, files, also);
		if (settled) remember(shown !== null, shown?.colors.only);
	}, [shown, onBench, files, settled]);
	useMode(shown);

	const [, set] = usePreference(Skin);
	const action = useAction();
	// A new answer of `t` or `set` must not start the twenty seconds again
	const name = asking?.name;
	const skin = asking?.skin;
	useEffect(() => {
		if (skin === undefined || name === undefined) return;
		return askKeep(
			{ ask: t("keepAsk", name), left: (seconds) => t("keepLeft", seconds), back: t("goBack"), keep: t("keepIt") },
			{
				onKeep: () => void action.overlap((ctx) => set(skin, ctx)).then(() => setAsking(null)),
				onBack: () => setAsking(null),
			},
		);
	}, [skin, name, setAsking]);

	const shelf = useHeld(MySkins, {}, SHELF);
	const rows = shelf.kind === "ready" ? shelf.held.data.skins : undefined;
	const all = [OFF, ...Object.keys(SKINS), ...(rows ?? []).filter(({ recipe }) => recipe !== null).map((row) => row.skin)];
	const next = all[(all.indexOf(chosen ?? OFF) + 1) % all.length] ?? OFF;
	useCommand(NextSkin, chosen === undefined ? undefined : () => action.run((ctx) => set(next, ctx)));
	const wearsOne = asking !== null || bench?.on === true || (chosen !== undefined && chosen !== OFF);
	useCommand(
		TakeOff,
		!wearsOne
			? undefined
			: () => {
					setAsking(null);
					setBench((before) => (before === null ? null : { ...before, on: false }));
					return action.run((ctx) => set(OFF, ctx));
				},
	);
	return null;
}

/**
 * Light or dark over the person's own theme: the one mode of the skin that shows, or what the panel shows a skin in;
 * theirs again after. Until the skin is known the page stays as the head script left it, and `leave` lets go at the end.
 */
function useMode(shown: Recipe | null | undefined): void {
	const [panel] = usePageSlot(Shown);
	const known = shown !== undefined;
	const only = shown?.colors.only;
	const mode = only ?? panel ?? undefined;
	const bar = shown && only !== undefined ? palette(shown, only).ground : undefined;
	useLayoutEffect(() => {
		if (known) holdMode(mode, bar);
	}, [known, mode, bar]);
}

/** The choice under Appearance, beside the theme. */
export function SkinPicker(named: PreferenceControlProps) {
	const [worn, set] = usePreference(Skin);
	const { t } = useMessages(messages);
	const shelf = useHeld(MySkins, {}, SHELF);
	const rows = shelf.kind === "ready" ? shelf.held.data.skins : [];
	const options = [
		{ value: OFF, label: t("off") },
		...Object.entries(SKINS).map(([value, recipe]) => ({ value, label: recipe.name })),
		...rows.filter(({ recipe }) => recipe !== null).map(({ skin, name }) => ({ value: skin as string, label: name })),
	];
	return (
		<PreferenceChoice
			data={{ "data-preference-choice": Skin.name }}
			onPick={set}
			options={options}
			value={worn}
			{...named}
		/>
	);
}
