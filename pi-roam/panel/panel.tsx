// The panel: beside a session's chat, and in the person's own preferences, where it does everything but talk to agents.

import type { SidePartProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useHostedRoute } from "@earendil-works/pi-roam/v1/web";
import type { PreferenceSectionProps } from "@earendil-works/pi-roam/v1/web/preferences";
import { PANEL } from "../engine/extra.ts";
import { boxed } from "../skins.ts";
import { Bench, BoxBench } from "./bench.tsx";
import styles from "./panel.module.css";
import { type Place, placeRoute, SHELF } from "./place.ts";
import { Shelf } from "./shelf.tsx";
import { Talking } from "./talk.tsx";

function Pages({ place, go }: { readonly place: Place; readonly go: (place: Place) => void }) {
	const recipe = place.kind === "box" ? boxed(place.name) : undefined;
	return (
		<div className={styles.panel} data-skinner-place={place.kind} {...{ [PANEL]: "" }}>
			{place.kind === "skin" ? (
				<Bench go={go} key={place.skin} skin={place.skin} />
			) : place.kind === "box" && recipe !== undefined ? (
				<BoxBench go={go} key={place.name} name={place.name} recipe={recipe} />
			) : (
				<Shelf go={go} />
			)}
		</div>
	);
}

export function SidePanel({ session, conversation, route }: SidePartProps<Place>) {
	return (
		<Talking conversation={conversation} session={session}>
			<Pages go={(place) => route.go(place)} place={route.value ?? SHELF} />
		</Talking>
	);
}

export function SkinsSection({ piece, onPiece }: PreferenceSectionProps) {
	const route = useHostedRoute(placeRoute, piece, onPiece);
	return <Pages go={(place) => route.go(place)} place={route.value ?? SHELF} />;
}
