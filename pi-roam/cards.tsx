// How the agents' calls look in the chat: a quiet step each, and a row with Open for a new skin and for references.

import { FileCard, IconButton } from "@earendil-works/elanor-react";
import type { FacetSelf, JsonObject } from "@earendil-works/pi-roam/v1";
import { OpenInFullIcon, ShapesIcon, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { mentionType } from "@earendil-works/pi-roam/v1/web/mentions";
import {
	type CardCall,
	type ItemCall,
	type Label,
	type ToolCard,
	toolCard,
	useSessionSide,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { MySkins, PictureMention, type SkinId, SkinMention } from "./contract.ts";
import { messages } from "./messages.ts";
import { SkinnerPart } from "./panel/place.ts";
import { GUIDE, OFFER, READ, SAVE } from "./tool-names.ts";

/** A call's arguments as sent; none for ones a settled script keeps only cut. */
const argsOf = ({ args }: Pick<CardCall, "args">): JsonObject => (args.kind === "object" ? args.value : {});

const isObject = (value: unknown): value is JsonObject =>
	typeof value === "object" && value !== null && !Array.isArray(value);

/** Whether a save brought a whole recipe: a new skin or a remade one, worth a row of its own. */
const isWhole = (args: CardCall["args"]): boolean => {
	// A settled script keeps only the first words of what it sent
	if (args.kind === "cut") return /"recipe"\s*:\s*\{\s*"name"\s*:/.test(args.text);
	const { recipe } = argsOf({ args });
	return isObject(recipe) && isObject(recipe.colors) && typeof recipe.name === "string";
};

export function skinnerCards(self: FacetSelf): void {
	const step = (done: "cardGuide" | "cardRead" | "cardSaved" | "cardOffered", now: "cardGuiding" | "cardReading" | "cardSaving" | "cardOffering"): ToolCard => ({
		describe: (call: CardCall): Label => {
			const { note: said } = argsOf(call);
			const note = typeof said === "string" ? said : undefined;
			return { kind: "tool", verb: messages.message(done), ...(note === undefined ? {} : { arg: note }) } as Label;
		},
		running: (): Label => ({ kind: "tool", verb: messages.message(now) }) as Label,
		summary: (count) => ({ message: messages.message("cardSteps", count), count }),
	});
	toolCard(self, GUIDE, { ...step("cardGuide", "cardGuiding"), input: () => null });
	toolCard(self, READ, step("cardRead", "cardReading"));
	toolCard(self, SAVE, { ...step("cardSaved", "cardSaving"), standalone: isWhole, item: MadeSkin });
	toolCard(self, OFFER, { ...step("cardOffered", "cardOffering"), standalone: true, item: Offered });

	mentionType(self, SkinMention, {
		title: messages.message("skins"),
		icon: ShapesIcon,
		open: ({ skin }) => ({ kind: "side", show: (side) => side.open(SkinnerPart, { kind: "skin", skin }) }),
		describe: () => messages.message("skin"),
	});
	mentionType(self, PictureMention, {
		title: messages.message("picture"),
		icon: ShapesIcon,
		open: ({ skin }) => ({ kind: "side", show: (side) => side.open(SkinnerPart, { kind: "skin", skin }) }),
		describe: () => messages.message("picture"),
	});
}

/** The skin a call was about: its subject's (all a settled script keeps), else its answer's. */
function skinOf(call: ItemCall): SkinId | undefined {
	const kept = call.subject?.skin;
	if (typeof kept === "string") return kept as SkinId;
	try {
		const answer: unknown = JSON.parse(call.output ?? "");
		return isObject(answer) && typeof answer.skin === "string" ? (answer.skin as SkinId) : undefined;
	} catch {
		return undefined;
	}
}

function MadeSkin({ call }: { readonly call: ItemCall }) {
	const { t } = useMessages(messages);
	const { recipe } = argsOf(call);
	const name = call.subject?.name ?? (isObject(recipe) ? recipe.name : undefined);
	return <Item call={call} said={t("cardSkin")} title={typeof name === "string" ? name : t("newSkin")} />;
}

function Offered({ call }: { readonly call: ItemCall }) {
	const { t } = useMessages(messages);
	const { references } = argsOf(call);
	const shown = call.subject?.shown ?? (Array.isArray(references) ? references.length : undefined);
	return (
		<Item
			call={call}
			said={typeof shown === "number" ? t("cardReferences", shown) : t("cardSkin")}
			title={t("cardBoard")}
		/>
	);
}

function Item({ call, title, said }: { readonly call: ItemCall; readonly title: string; readonly said: string }) {
	const { t } = useMessages(messages);
	const side = useSessionSide();
	const skin = skinOf(call);
	const mine = useHeld(MySkins, {}, []);
	const plain = mine.kind === "ready" ? mine.held.plain : undefined;
	const action = useAction(plain);
	const open = () => {
		if (skin === undefined || side === undefined) return;
		// One the agents started on their own is nobody's until someone opens it; for one's own this changes nothing
		void action
			.run(async (ctx) => plain?.take({ skin, session: call.session }, ctx))
			.then(() => side.open(SkinnerPart, { kind: "skin", skin }));
	};
	const canOpen = skin !== undefined && side !== undefined;
	return (
		<FileCard.Root data-skinner-item={skin}>
			<FileCard.Icon>
				<ShapesIcon />
			</FileCard.Icon>
			<FileCard.Title render={canOpen ? <button onClick={open} type="button" /> : <span />}>{title}</FileCard.Title>
			<FileCard.Description>{said}</FileCard.Description>
			{canOpen ? (
				<FileCard.Actions>
					<IconButton
						aria-label={`${t("open")} ${title}`}
						density="default"
						disabled={action.pending}
						hierarchy="tertiary"
						onClick={open}
					>
						<OpenInFullIcon />
					</IconButton>
				</FileCard.Actions>
			) : null}
		</FileCard.Root>
	);
}
