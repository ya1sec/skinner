// Where the panel is: the shelf, one of the person's skins, or a skin of the box.

import type { RouteShape } from "@earendil-works/pi-roam/v1/web";
import type { SkinId } from "../contract.ts";
import { skinnerWeb } from "../state.ts";

export type Place =
	| { readonly kind: "shelf" }
	| { readonly kind: "skin"; readonly skin: SkinId }
	| { readonly kind: "box"; readonly name: string };

export const SHELF: Place = { kind: "shelf" };

/** The panel beside a session's chat. */
export const SkinnerPart = skinnerWeb.sidePart<Place>("skins");

export const placeRoute: RouteShape<Place> = {
	parse: (segments) => {
		const [kind, name] = segments;
		if (kind === undefined) return { value: SHELF, inner: [] };
		if (segments.length !== 2 || name === undefined || !/^[a-z0-9-]{1,64}$/.test(name)) return undefined;
		if (kind === "box") return { value: { kind, name }, inner: [] };
		return kind === "skin" ? { value: { kind, skin: name as SkinId }, inner: [] } : undefined;
	},
	format: (place) =>
		place.kind === "shelf" ? [] : place.kind === "box" ? ["box", place.name] : ["skin", place.skin],
};
