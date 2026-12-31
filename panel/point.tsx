// Pointing at a part of the app to say what is off about it. A clear sheet lies over the window meanwhile, so a click
// reaches nothing under it.

import { createPortal, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useRef, useState } from "react";
import { PANEL } from "../engine/extra.ts";
import { E, P } from "../engine/names.ts";
import { messages } from "../messages.ts";
import type { Group } from "./controls.tsx";
import styles from "./panel.module.css";

/** The parts there are words for, from the inside out, and the controls that belong to each. */
const PARTS = [
	["request", "[data-reveal-border]", "color"],
	["code", "[data-code-snippet]", "color"],
	["table", E("table-module_container"), "shape"],
	["mine", `[data-transcript-user] ${E("message-module_bubble")}`, "chat"],
	["send", "[data-composer-send]", "shape"],
	["box", "[data-composer]", "shape"],
	["button", "button, [role='button']", "shape"],
	["field", "input, textarea, select", "shape"],
	["reply", "[data-transcript-answer]", "chat"],
	["tab", "[data-pane-tab]", "shape"],
	["row", "[data-coding-item]", "shape"],
	["sidebar", "[data-coding-sidebar]", "color"],
	["top", "[data-title-bar]", "color"],
	["page", `[data-transcript-scroller], ${P("coding_main")}`, "color"],
] as const satisfies readonly (readonly [name: string, selector: string, group: Group])[];

export type PartName = (typeof PARTS)[number][0];

type Found = { readonly name: PartName; readonly group: Group; readonly box: DOMRect };

function under(x: number, y: number): Found | "panel" | undefined {
	const element = document.elementsFromPoint(x, y).find((one) => one.closest("[data-skinner-pointing]") === null);
	if (element === undefined) return undefined;
	if (element.closest(`[${PANEL}]`) !== null) return "panel";
	for (const [name, selector, group] of PARTS) {
		const part = element.closest(selector);
		if (part !== null) return { name, group, box: part.getBoundingClientRect() };
	}
	return undefined;
}

export function Pointing({
	onPoint,
	onEnd,
}: {
	readonly onPoint: (name: PartName, group: Group) => void;
	readonly onEnd: () => void;
}) {
	const { t } = useMessages(messages);
	const [over, setOver] = useState<Found>();
	const end = useRef(onEnd);
	end.current = onEnd;
	useEffect(() => {
		const key = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopPropagation();
			end.current();
		};
		addEventListener("keydown", key, true);
		return () => removeEventListener("keydown", key, true);
	}, []);
	const at = (x: number, y: number) => {
		const found = under(x, y);
		return found === "panel" ? undefined : found;
	};
	return createPortal(
		// biome-ignore lint/a11y/noStaticElementInteractions: what it points at is seen; Escape ends it.
		// biome-ignore lint/a11y/useKeyWithClickEvents: a pointer's own way of saying which part is meant.
		<div
			className={styles.pointing}
			data-skinner-pointing=""
			onClick={(event) => {
				const found = under(event.clientX, event.clientY);
				if (found === undefined) return;
				if (found !== "panel") onPoint(found.name, found.group);
				onEnd();
			}}
			onPointerMove={(event) => setOver(at(event.clientX, event.clientY))}
			{...{ [PANEL]: "" }}
		>
			{over === undefined ? null : (
				<div
					className={styles.pointed}
					style={{ left: over.box.left, top: over.box.top, width: over.box.width, height: over.box.height }}
				>
					<span data-low={over.box.top < 40 ? "" : undefined}>{t("part", over.name)}</span>
				</div>
			)}
		</div>,
		document.body,
	);
}
