// The agents, from the panel. What is asked is an ordinary message in the chat beside it, with the skin and its pictures
// as mentions; what comes of it is read from the same run the chat shows.

import { type SessionId, uuidv7 } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { mentionPart } from "@earendil-works/pi-roam/v1/mentions";
import { AgentConversation, type RunState, type SendPart } from "@earendil-works/pi-roam/v1/sessions";
import { useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useSessionAgent } from "@earendil-works/pi-roam/v1/web/sessions";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import { type Doing, PictureMention, type SkinId, SkinMention } from "../contract.ts";
import { messages } from "../messages.ts";

/** The chat the panel stands beside. */
export type At = { readonly session: SessionId; readonly conversation: ConversationKey };

/** What is asked about a skin. */
export type Wish = {
	readonly skin: SkinId;
	readonly name: string;
	readonly doing: Doing;
	readonly words: string;
	readonly points: readonly string[];
	/** References whose pictures go along, by `ref`. */
	readonly pictures: readonly { readonly ref: string; readonly title: string }[];
};

export type Talk = At & {
	readonly run: RunState | undefined;
	/** Sends it; answers why it could not be sent. None without leave to send. */
	readonly ask: ((wish: Wish) => Promise<string | undefined>) | undefined;
	readonly stop: (() => void) | undefined;
};

/** How many pictures one message may show the agents (Roam's own limit). */
const PICTURES = 4;
const CONVERSATIONS = ["conversations"] as const;

const TalkContext = createContext<Talk | undefined>(undefined);

/** The chat beside the panel; none in Preferences. */
export function useTalk(): Talk | undefined {
	return useContext(TalkContext);
}

export function Talking({ session, conversation, children }: At & { readonly children: ReactNode }) {
	const { t } = useMessages(messages);
	const hold = useHeld(AgentConversation, { session, conversation }, []);
	const can = hold.kind === "ready" ? hold.held.can : undefined;
	const send = can?.send;
	const stop = can?.stop;
	const action = useAction(send);
	const stopping = useAction(stop);
	const agent = useSessionAgent(session, CONVERSATIONS);
	const run =
		agent.kind === "ready"
			? agent.held.data.conversations.rows.find((one) => one.conversation === conversation)?.run
			: undefined;
	const talk = useMemo<Talk>(
		() => ({
			session,
			conversation,
			run,
			ask:
				send === undefined
					? undefined
					: async (wish) => {
							const parts = partsOf(wish, t);
							const answer = await action.overlap((ctx) =>
								send.submit({ parts, whenBusy: "steer", requestId: uuidv7() }, ctx),
							);
							return answer.kind === "failed" ? answer.error : undefined;
						},
			stop: stop === undefined ? undefined : () => void stopping.run((ctx) => stop.abort(ctx)),
		}),
		[session, conversation, run, send, stop, action, stopping, t],
	);
	return <TalkContext.Provider value={talk}>{children}</TalkContext.Provider>;
}

const useWords = () => useMessages(messages);
type T = ReturnType<typeof useWords>["t"];

/** The message as the chat shows it: short, in the person's language. Its mentions carry the rest to the agents. */
function partsOf({ skin, name, doing, words, points, pictures }: Wish, t: T): SendPart[] {
	const it = mentionPart(SkinMention, { skin, doing }, name || t("newSkin"));
	// The chip says the name, and the first words are the name until there is a better one
	const more = words.trim() === name.trim() ? "" : words.trim();
	const said = [more, points.length === 0 ? "" : t("about", points.join(", "))].filter((one) => one !== "");
	const parts: SendPart[] = [`${t(doing === "find" ? "sayFind" : doing === "make" ? "sayMake" : "sayChange")} `, it];
	if (doing !== "change")
		for (const { ref, title } of pictures.slice(0, PICTURES))
			parts.push(" ", mentionPart(PictureMention, { skin, ref }, title || t("picture")));
	if (doing === "change" && pictures.length > 0) {
		parts.push(` ${t("withThese")}`);
		for (const { ref, title } of pictures.slice(0, PICTURES))
			parts.push(" ", mentionPart(PictureMention, { skin, ref }, title || t("picture")));
	}
	if (said.length > 0) parts.push(`\n\n${said.join("\n")}`);
	return parts;
}
