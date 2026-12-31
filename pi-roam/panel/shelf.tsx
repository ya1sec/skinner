// The panel's start: say what a skin should feel like, or drop pictures; and every skin the person has.

import { IconButton } from "@earendil-works/elanor-react";
import {
	ErrorLine,
	Menu,
	MoreHorizIcon,
	UploadFileIcon,
	useAction,
	useHeld,
	useHost,
	useMessages,
	usePageSlot,
	usePopup,
} from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useMemo, useRef, useState } from "react";
import { MySkins, SkinBook, type SkinId } from "../contract.ts";
import type { Mode, Recipe } from "../engine/recipe.js";
import type { Picture } from "../look.ts";
import { messages } from "../messages.ts";
import { Skin } from "../preferences.ts";
import { OFF, SKINS } from "../skins.ts";
import { Asking } from "../state.ts";
import { recipeFrom } from "../worn.tsx";
import { Ask, DropZone, usePictures } from "./ask.tsx";
import { isRecipe, openRecipe } from "./files.ts";
import { asRef, bringIn, linksIn } from "./make.ts";
import { Mini } from "./mini.tsx";
import styles from "./panel.module.css";
import type { Place } from "./place.ts";
import { useScheme } from "./scheme.ts";
import { useTalk } from "./talk.tsx";

const SHELF = ["skins"] as const;

export function Shelf({ go }: { readonly go: (place: Place) => void }) {
	const { t } = useMessages(messages);
	const host = useHost();
	const talk = useTalk();
	const hold = useHeld(MySkins, {}, SHELF);
	const mine = hold.kind === "ready" ? hold.held.plain : undefined;
	const rows = hold.kind === "ready" ? hold.held.data.skins : undefined;
	const action = useAction();
	const [trouble, setTrouble] = useState<string>();
	const [worn] = usePreference(Skin);
	const [asking] = usePageSlot(Asking);
	const on = asking?.skin ?? worn;
	const mode = useScheme();
	const picker = useRef<HTMLInputElement>(null);

	const open = async (files: readonly File[]) => {
		setTrouble(undefined);
		for (const file of files) {
			const recipe = isRecipe(file) ? await openRecipe(file) : undefined;
			if (recipe === undefined) {
				setTrouble(t("notRecipeFile", file.name));
				continue;
			}
			if (mine === undefined) return;
			const answer = await action.overlap((ctx) =>
				mine.make(
					{ recipe, note: t("noteOpened"), ...(talk === undefined ? {} : { session: talk.session }) },
					ctx,
				),
			);
			if (answer.kind === "failed") setTrouble(answer.error);
			else go({ kind: "skin", skin: answer.value.skin });
		}
	};
	const held = usePictures((files) => void open(files));

	const begin = async (words: string, pictures: readonly Picture[]): Promise<boolean> => {
		if (mine === undefined || talk?.ask === undefined) return false;
		const { ask, session } = talk;
		setTrouble(undefined);
		const { rest, links } = linksIn(words);
		const shots = pictures.map((picture) => asRef(picture));
		const name = (rest.split("\n")[0] || pictures[0]?.title || links[0]?.title || "").slice(0, 40).trim();
		const answer = await action.run(async (ctx) => {
			const { skin } = await mine.make({ words: rest, session }, ctx);
			if (shots.length + links.length > 0) {
				const book = await host.get(SkinBook, { skin }, ctx);
				try {
					await bringIn(
						book,
						{ refs: [...links, ...shots], pictures, draft: { name: name || t("newSkin"), note: t("noteDraft") } },
						ctx,
					);
				} finally {
					book.release();
				}
			}
			return skin;
		});
		if (answer.kind !== "done") {
			if (answer.kind === "failed") setTrouble(answer.error);
			return false;
		}
		const failed = await ask({
			skin: answer.value,
			name,
			doing: shots.length + links.length > 0 ? "make" : "find",
			words: rest,
			points: [],
			pictures: shots,
		});
		go({ kind: "skin", skin: answer.value });
		if (failed !== undefined) setTrouble(failed);
		return true;
	};

	return (
		<DropZone take={held.take}>
			<div className={styles.shelf}>
				{talk === undefined ? (
					<p className={styles.lead}>{t("noChat")}</p>
				) : (
					<>
						<h2 className={styles.title}>{t("startTitle")}</h2>
						<Ask
							accept="image/*,.json,.js,.ts"
							action={held.pictures.length > 0 ? t("makeIt") : t("findThem")}
							disabled={talk.ask === undefined || mine === undefined}
							held={held}
							label={t("startTitle")}
							onSend={begin}
							placeholder={t("startHint")}
							tall
						/>
					</>
				)}
				{trouble === undefined ? null : <ErrorLine text={trouble} />}
				<div className={styles.shelfHead}>
					<h3>{t("yourSkins")}</h3>
					<button className={styles.link} onClick={() => picker.current?.click()} type="button">
						<UploadFileIcon />
						{t("openFile")}
					</button>
					<input
						accept=".json,.js,.ts,application/json"
						aria-hidden="true"
						className={styles.hidden}
						onChange={(event) => {
							void open([...(event.currentTarget.files ?? [])]);
							event.currentTarget.value = "";
						}}
						ref={picker}
						tabIndex={-1}
						type="file"
					/>
				</div>
				<ul className={styles.cards}>
					{(rows ?? []).map((row) => (
						<Card
							key={row.skin}
							mode={mode}
							name={row.name || t("newSkin")}
							on={on === row.skin}
							onOpen={() => go({ kind: "skin", skin: row.skin })}
							recipe={row.recipe}
							skin={row.skin}
							worn={row.skin}
						/>
					))}
					{Object.entries(SKINS).map(([name, recipe]) => (
						<Card
							key={name}
							mode={mode}
							name={recipe.name}
							note={t("inTheBox")}
							on={on === name}
							onOpen={() => go({ kind: "box", name })}
							recipe={recipe}
							worn={name}
						/>
					))}
				</ul>
				{hold.kind === "failed" ? <ErrorLine text={hold.error} /> : null}
			</div>
		</DropZone>
	);
}

function Card({
	name,
	note,
	recipe: json,
	mode,
	on,
	onOpen,
	worn,
	skin,
}: {
	readonly name: string;
	readonly note?: string;
	readonly recipe: unknown;
	readonly mode: Mode;
	readonly on: boolean;
	readonly onOpen: () => void;
	readonly worn: string;
	/** The person's own; none for one of the box. */
	readonly skin?: SkinId;
}) {
	const { t } = useMessages(messages);
	const recipe = useMemo(() => recipeFrom(json), [json]);
	return (
		<li className={styles.card} data-skinner-card={worn}>
			<button className={styles.cardOpen} onClick={onOpen} type="button">
				{recipe === undefined ? <span className={styles.noMini}>{t("noVersion")}</span> : <Mini mode={mode} recipe={recipe} />}
				<span className={styles.cardName}>
					<b>{name}</b>
					{on ? <small className={styles.on}>{t("on")}</small> : note === undefined ? null : <small>{note}</small>}
				</span>
			</button>
			<CardMenu name={name} on={on} recipe={recipe} skin={skin} worn={worn} />
		</li>
	);
}

function CardMenu({
	name,
	recipe,
	on,
	worn,
	skin,
}: {
	readonly name: string;
	readonly recipe: Recipe | undefined;
	readonly on: boolean;
	readonly worn: string;
	readonly skin: SkinId | undefined;
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const { wear, takeOff } = useWear();
	const acts = useActs(skin, recipe);
	return (
		<Menu.Root popup={popup}>
			<Menu.Trigger
				render={
					<IconButton aria-label={t("more", name)} className={styles.cardMore} hierarchy="tertiary">
						<MoreHorizIcon />
					</IconButton>
				}
			/>
			<Menu.Portal>
				<Menu.Positioner align="end" sideOffset={4}>
					<Menu.Popup>
						{recipe === undefined ? null : (
							<Menu.Item onClick={() => (on ? takeOff() : wear(worn, name))}>{on ? t("takeOff") : t("wear")}</Menu.Item>
						)}
						{recipe === undefined ? null : <Menu.Item onClick={() => acts.copy()}>{t("copy")}</Menu.Item>}
						{skin === undefined ? null : <DeleteItem onDelete={() => acts.remove()} />}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

/** Deletes for good at the second press: there is no way back from it. */
export function DeleteItem({ onDelete }: { readonly onDelete: () => void }) {
	const { t } = useMessages(messages);
	const [sure, setSure] = useState(false);
	return (
		<Menu.Item className={sure ? styles.bad : undefined} closeOnClick={sure} onClick={() => (sure ? onDelete() : setSure(true))}>
			{sure ? t("deleteSure") : t("delete")}
		</Menu.Item>
	);
}

/** Putting a skin on (this window at once, for good after "Keep it?") and taking it off. */
export function useWear(): { readonly wear: (skin: string, name: string) => void; readonly takeOff: () => void } {
	const [worn, set] = usePreference(Skin);
	const [, setAsking] = usePageSlot(Asking);
	const action = useAction();
	return {
		wear: (skin, name) => setAsking(skin === worn ? null : { skin, name }),
		takeOff: () => {
			setAsking(null);
			if (worn !== OFF) void action.overlap((ctx) => set(OFF, ctx));
		},
	};
}

/** Copying and deleting a skin. A deleted one that is on comes off first. */
export function useActs(
	skin: SkinId | undefined,
	recipe: Recipe | undefined,
): {
	readonly copy: (then?: (skin: SkinId) => void) => void;
	readonly remove: (then?: () => void) => void;
	readonly error: string | undefined;
} {
	const { t } = useMessages(messages);
	const hold = useHeld(MySkins, {}, []);
	const mine = hold.kind === "ready" ? hold.held.plain : undefined;
	const action = useAction();
	const [worn, set] = usePreference(Skin);
	const [asking, setAsking] = usePageSlot(Asking);
	return {
		error: action.error,
		copy: (then) => {
			if (mine === undefined || recipe === undefined) return;
			const name = t("copyOf", recipe.name).slice(0, 40);
			void action
				.run((ctx) =>
					skin === undefined
						? mine.make({ recipe: { ...recipe, name }, note: t("noteCopied") }, ctx)
						: mine.copy({ skin, name }, ctx),
				)
				.then((answer) => answer.kind === "done" && then?.(answer.value.skin));
		},
		remove: (then) => {
			if (mine === undefined || skin === undefined) return;
			if (asking?.skin === skin) setAsking(null);
			void action
				.run(async (ctx) => {
					if (worn === skin) await set(OFF, ctx);
					await mine.remove({ skin }, ctx);
				})
				.then((answer) => answer.kind === "done" && then?.());
		},
	};
}
