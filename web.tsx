// The page's half: the skin itself, its choice under Appearance, the panel that makes and changes skins, and how the
// agents' work on one looks in the chat.

import { contribute, defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { CheckRow, type Command, command, pageHold, ShapesIcon, useCommand } from "@earendil-works/pi-roam/v1/web";
import { switchesPage } from "@earendil-works/pi-roam/v1/web/harness";
import { preferenceSection, preferenceView } from "@earendil-works/pi-roam/v1/web/preferences";
import { SessionParts, type SideCommandsProps, sidePart } from "@earendil-works/pi-roam/v1/web/transcript";
import { skinnerCards } from "./cards.tsx";
import { SKINNER_SWITCHES, SkinnerToolsKind } from "./contract.ts";
import { messages } from "./messages.ts";
import { SidePanel, SkinsSection } from "./panel/panel.tsx";
import { type Place, placeRoute, SkinnerPart } from "./panel/place.ts";
import { skinnerPlugin } from "./plugin.ts";
import { Skin } from "./preferences.ts";
import { leave, remember } from "./wearing.ts";
import { NextSkin, SkinHold, SkinPicker, TakeOff } from "./worn.tsx";

/** Opens the panel beside the chat on screen. */
const MakeSkin: Command = {
	id: skinnerPlugin.id("make"),
	title: messages.message("makeCommand"),
	searchTerms: [messages.message("skin"), messages.message("look"), messages.message("theme")],
};

function PanelCommands({ open }: SideCommandsProps<Place>) {
	useCommand(MakeSkin, () => {
		open();
		return undefined;
	});
	return null;
}

export default defineFacet((host, self) => {
	self.contribute(Translations, messages.translations);
	contribute(host, skinnerPlugin.id("leaving"), (page) => {
		page.open(
			async () => undefined,
			(_nothing, reason) => {
				// A reload of the plugin keeps the skin on, so nothing blinks; off or removed, nothing stays
				if (reason.kind !== "end") return;
				leave();
				remember(false);
			},
		);
	});
	pageHold(self, SkinHold);
	command(self, NextSkin);
	command(self, TakeOff);
	command(self, MakeSkin);
	preferenceView(self, {
		preference: Skin,
		title: messages.message("skin"),
		group: messages.message("appearance"),
		component: SkinPicker,
	});
	preferenceSection(self, {
		name: "skins",
		title: messages.message("skins"),
		icon: ShapesIcon,
		component: SkinsSection,
	});
	self.contribute(SessionParts, [
		sidePart({
			token: SkinnerPart,
			title: messages.message("skins"),
			icon: ShapesIcon,
			component: SidePanel,
			route: placeRoute,
			commands: PanelCommands,
		}),
	]);
	skinnerCards(self);
	switchesPage(self, SkinnerToolsKind, {
		makeRow: CheckRow,
		title: messages.message("tools"),
		icon: ShapesIcon,
		switches: SKINNER_SWITCHES,
		note: messages.message("toolsNote"),
		hiddenLine: messages.message("toolsHidden"),
		labels: {
			guide: { label: messages.message("toolGuide") },
			read: { label: messages.message("toolRead") },
			save: { label: messages.message("toolSave") },
			offer: { label: messages.message("toolOffer") },
		},
	});
});
