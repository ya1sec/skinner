// One skin on the bench: its colours, type and shape by hand, the agents by words, its versions, and putting it on.
// While it is open the app itself wears it, in this window only.

import { Button, IconButton, SegmentedControl, Switch } from "@earendil-works/elanor-react";
import type { JsonValue } from "@earendil-works/pi-roam/v1";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	CloseSmallIcon,
	ErrorLine,
	Menu,
	MoreHorizIcon,
	useAction,
	useHeld,
	useHost,
	useLinks,
	useMessages,
	usePageSlot,
	usePopup,
} from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { TimeAgo, useFailureWords } from "@earendil-works/pi-roam/v1/web/sessions";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Book, type Doing, type Found, type NewRef, type Ref, SkinBook, type SkinId } from "../contract.ts";
import { drawn, hardToRead, palette } from "../engine/modes.ts";
import { type Mode, type Recipe, stack } from "../engine/recipe.js";
import { useFaces } from "../faces.ts";
import { type Picture, readPicture } from "../look.ts";
import { merge } from "../merge.ts";
import { messages } from "../messages.ts";
import { Skin } from "../preferences.ts";
import { Asking, Bench as OnBench, LastAsked, Shown, TryingOn } from "../state.ts";
import { recipeFrom } from "../worn.tsx";
import { Ask, DropZone, usePictures } from "./ask.tsx";
import { Board, useFetch } from "./board.tsx";
import { Controls, type Group } from "./controls.tsx";
import { Color, type Edit, fontName } from "./fields.tsx";
import { savePlugin, saveRecipe } from "./files.ts";
import { asRef, bringIn, linksIn } from "./make.ts";
import styles from "./panel.module.css";
import { type Place, SHELF } from "./place.ts";
import { type PartName, Pointing } from "./point.tsx";
import { useScheme } from "./scheme.ts";
import { DeleteItem, useActs, useWear } from "./shelf.tsx";
import { useTalk } from "./talk.tsx";

const READ = ["book", "versions"] as const;
/** How many parts one message points at. */
const POINTS_MAX = 3;

type Go = (place: Place) => void;

/** One of the person's own. */
export function Bench({ skin, go }: { readonly skin: SkinId; readonly go: Go }) {
	const { t } = useMessages(messages);
	const hold = useHeld(SkinBook, { skin }, READ);
	if (hold.kind === "loading") return <p className={styles.quiet}>{t("loading")}</p>;
	if (hold.kind !== "ready")
		return (
			<div className={styles.lone}>
				<Head go={go} name={t("newSkin")} />
				{hold.kind === "failed" ? <ErrorLine text={hold.error} /> : <p className={styles.quiet}>{t("gone")}</p>}
			</div>
		);
	return <Open go={go} held={hold.held} />;
}

type HeldBook = Extract<ReturnType<typeof useHeld<typeof SkinBook, typeof READ>>, { kind: "ready" }>["held"];

/** The skin with what is being dragged: shown at once, a version only when it is let go. */
function useEdit(held: HeldBook): { recipe: Recipe | undefined; edit: Edit | undefined; error: string | undefined } {
	const { plain } = held;
	const { book } = held.data;
	const action = useAction(plain);
	const [drag, setDrag] = useState<JsonValue>();
	const out = useRef(0);
	const saved = useMemo(() => recipeFrom(book.recipe), [book.recipe]);
	const recipe = useMemo(
		() => (drag === undefined ? saved : (recipeFrom(merge(book.recipe, drag)) ?? saved)),
		[drag, saved, book.recipe],
	);
	const hold = useCallback((patch: JsonValue) => setDrag((before) => join(before, patch)), []);
	const put = useCallback(
		(patch: JsonValue, note: string) => {
			hold(patch);
			out.current++;
			void action
				.overlap((ctx) => plain.change({ patch, note }, ctx))
				// The page has the new version by then; an earlier change's end must not undo a later one's drag
				.finally(() => {
					out.current--;
					if (out.current === 0) setDrag(undefined);
				});
		},
		[action, plain, hold],
	);
	const edit = useMemo(() => (recipe === undefined ? undefined : { recipe, hold, put }), [recipe, hold, put]);
	return { recipe, edit, error: action.error };
}

/** Two patches as one, a field put back to being worked out (`null`) included. */
function join(before: JsonValue | undefined, next: JsonValue): JsonValue {
	const isObject = (value: JsonValue | undefined): value is { readonly [key: string]: JsonValue } =>
		typeof value === "object" && value !== null && !Array.isArray(value);
	if (!isObject(before) || !isObject(next)) return next;
	const all: Record<string, JsonValue> = { ...before };
	for (const [key, value] of Object.entries(next)) all[key] = join(before[key], value);
	return all;
}

/** Shows `recipe` on the app while this is on the page, and lets go of it after. */
function useOnApp(recipe: Recipe | undefined): readonly [boolean, (on: boolean) => void] {
	const [on, setOn] = usePageSlot(TryingOn);
	const [, setBench] = usePageSlot(OnBench);
	const [, setShown] = usePageSlot(Shown);
	const json = recipe as unknown as JsonValue | undefined;
	useEffect(() => {
		setBench(json === undefined ? null : { recipe: json, on });
	}, [json, on, setBench]);
	useEffect(
		() => () => {
			setBench(null);
			setShown(null);
		},
		[setBench, setShown],
	);
	return [on, setOn];
}

function Open({ held, go }: { readonly held: HeldBook; readonly go: Go }) {
	const { t } = useMessages(messages);
	const host = useHost();
	const links = useLinks();
	const talk = useTalk();
	const { plain } = held;
	const { book, versions } = held.data;
	const { skin, refs, found } = book;
	const { recipe, edit, error } = useEdit(held);
	const [on, setOn] = useOnApp(recipe);
	const page = useScheme();
	const mode = recipe === undefined ? page : drawn(recipe, page);
	const action = useAction(plain);
	const [board, setBoard] = useState(false);
	const [open, setOpen] = useState<ReadonlySet<Group>>(new Set());
	const [points, setPoints] = useState<readonly PartName[]>([]);
	const [pointing, setPointing] = useState(false);
	const [trouble, setTrouble] = useState<string>();
	const [asked, setAsked] = usePageSlot(LastAsked, skin);
	const held8 = usePictures();
	const get = useFetch(skin);
	const acts = useActs(skin, recipe);
	const { files } = useFaces([recipe]);
	const name = recipe?.name ?? book.words.split("\n")[0]?.slice(0, 40) ?? "";

	// Open beside this chat, so its agents can read and change it
	const session = talk?.session;
	useEffect(() => {
		if (session !== undefined) void action.overlap((ctx) => plain.open({ session }, ctx));
	}, [session, plain, skin]);

	// New references are worth a look; the first version is what one came for
	const offered = found.length;
	const before = useRef({ offered, versions: book.last });
	useEffect(() => {
		if (offered > 0 && offered !== before.current.offered) setBoard(true);
		else if (book.last > before.current.versions) setBoard(false);
		before.current = { offered, versions: book.last };
	}, [offered, book.last]);
	const onBoard = (board || recipe === undefined) && offered > 0;

	const run = talk?.run;
	const busy = run?.kind === "busy";
	const failure = useFailureWords(run?.kind === "failed" ? run : undefined);
	useEffect(() => {
		if (asked !== null && !asked.begun && busy) setAsked({ ...asked, begun: true });
	}, [asked, busy, setAsked]);
	const came = asked !== null && (book.last > asked.version || book.at !== asked.version || offered !== asked.found);

	const ask = async (
		doing: Doing,
		words: string,
		{ pictures = [], pointed = [] }: { pictures?: readonly Pick<Ref, "ref" | "title">[]; pointed?: readonly string[] } = {},
	): Promise<boolean> => {
		if (talk?.ask === undefined) return false;
		setTrouble(undefined);
		const failed = await talk.ask({ skin, name, doing, words, points: pointed, pictures });
		if (failed !== undefined) {
			setTrouble(failed);
			return false;
		}
		setAsked({
			doing,
			words,
			points: pointed,
			pictures: pictures.map(({ ref }) => ref),
			version: book.at,
			found: offered,
			begun: false,
		});
		return true;
	};
	const again = () => {
		if (asked === null) return;
		void ask(asked.doing, asked.words, {
			pointed: asked.points,
			pictures: refs.filter(({ ref }) => asked.pictures.includes(ref)),
		});
	};

	const bring = (more: readonly NewRef[], pictures: readonly Picture[]) =>
		action.run(async (ctx) => {
			const own = await host.get(SkinBook, { skin }, ctx);
			try {
				await bringIn(
					own,
					{
						refs: more,
						pictures,
						draft: recipe === undefined ? { name: name || t("newSkin"), note: t("noteDraft") } : undefined,
					},
					ctx,
				);
			} finally {
				own.release();
			}
		});

	const send = async (said: string, pictures: readonly Picture[]): Promise<boolean> => {
		const { rest, links: addresses } = linksIn(said);
		const shots = pictures.map((picture) => asRef(picture));
		const more = [...addresses, ...shots];
		if (more.length > 0) {
			const answer = await bring(more, pictures);
			if (answer.kind !== "done") {
				if (answer.kind === "failed") setTrouble(answer.error);
				return false;
			}
		}
		const pointed = points.map((part) => t("part", part));
		const doing = more.length > 0 && recipe === undefined ? "make" : recipe === undefined || onBoard ? "find" : "change";
		const sent = await ask(doing, rest, { pictures: shots, pointed });
		if (sent) setPoints([]);
		return sent;
	};

	const use = async (kept: readonly Found[]) => {
		setTrouble(undefined);
		const pictures: Picture[] = [];
		const more: NewRef[] = [];
		for (const one of kept) {
			if (refs.some(({ url }) => url === one.url)) continue;
			try {
				const picture = { ...(await readPicture((await get(one.image)).blob)), title: one.title };
				pictures.push(picture);
				more.push(asRef(picture, one));
			} catch {
				more.push({ ...asRef({ title: one.title, thumb: "", data: "", pixels: new Uint8ClampedArray() }, one) });
			}
		}
		const clean = more.map(({ thumb, picture, ...ref }) => ({
			...ref,
			...(thumb ? { thumb } : {}),
			...(picture ? { picture } : {}),
		}));
		const answer = await bring(clean, pictures);
		if (answer.kind === "failed") setTrouble(answer.error);
		if (answer.kind !== "done") return;
		const all = [...refs, ...clean];
		const shown = all.filter((ref) => kept.some(({ url }) => url === ref.url) && ref.thumb !== undefined);
		if (await ask("make", book.words, { pictures: shown })) setBoard(false);
	};

	const wanted = busy
		? { kind: "busy", text: asked === null || came ? t("working") : t(DOING[asked.doing]) }
		: trouble !== undefined || error !== undefined
			? { kind: "bad", text: trouble ?? error ?? "" }
			: asked === null || came || !asked.begun
				? undefined
				: run?.kind === "failed"
					? { kind: "bad", text: failure ?? t("failed") }
					: run?.kind === "stopped"
						? { kind: "said", text: t("stopped") }
						: { kind: "said", text: t("nothingCame") };
	const last = versions.find(({ n }) => n === book.at);
	const kept = found.filter((one) => one.kept);

	return (
		<DropZone take={held8.take}>
			<Head
				go={go}
				menu={
					<BenchMenu
						onCopy={recipe === undefined ? undefined : () => acts.copy((copy) => go({ kind: "skin", skin: copy }))}
						onDelete={() => acts.remove(() => go(SHELF))}
						onOpenChat={
							book.session === null || book.session === session
								? undefined
								: () => links.open({ kind: "workspace", workspace: book.session as NonNullable<typeof book.session> })
						}
						onSavePlugin={
							recipe === undefined ? undefined : () => void action.overlap(() => savePlugin(recipe, files))
						}
						onSaveRecipe={recipe === undefined ? undefined : () => saveRecipe(recipe)}
					/>
				}
				name={name || t("newSkin")}
				onName={edit === undefined ? undefined : (next) => edit.put({ name: next }, t("noteRenamed"))}
			/>
			{recipe === undefined ? null : (
				<Bar
					mode={mode}
					name={recipe.name}
					on={on}
					only={recipe.colors.only}
					onPoint={talk === undefined ? undefined : () => setPointing(true)}
					pointing={pointing}
					setOn={setOn}
					skin={skin}
				/>
			)}
			<div className={styles.body}>
				{recipe === undefined || recipe.feels === "" ? null : <p className={styles.feels}>{recipe.feels}</p>}
				<From
					board={offered > 0 ? { shown: onBoard, toggle: () => setBoard(!onBoard) } : undefined}
					canBack={recipe !== undefined}
					onDrop={(ref) => void action.overlap((ctx) => plain.dropRef({ ref }, ctx))}
					refs={refs}
				/>
				{onBoard ? (
					<Board
						found={found}
						onKeep={(image, kept) => void action.overlap((ctx) => plain.keep({ image, kept }, ctx))}
						skin={skin}
					/>
				) : recipe === undefined || edit === undefined ? (
					<p className={styles.quiet}>{busy ? t("waiting") : t("nothingYet")}</p>
				) : (
					<Hand edit={edit} mode={mode} open={open} recipe={recipe} setOpen={setOpen} />
				)}
			</div>
			<footer className={styles.foot}>
				{onBoard && talk?.ask !== undefined && !busy ? (
					<Button
						disabled={kept.length === 0}
						hierarchy="primary"
						onClick={() => void use(kept)}
						pending={action.pending}
					>
						{kept.length === 0 ? t("useNone") : t("useThese", kept.length)}
					</Button>
				) : null}
				{wanted === undefined ? (
					last?.by === "agent" && last.note !== "" && !onBoard ? (
						<p className={styles.said}>{last.note}</p>
					) : null
				) : (
					<p className={styles.said} data-kind={wanted.kind} role="status">
						{wanted.text}
						{wanted.kind !== "busy" && asked !== null && !came ? (
							<button className={styles.link} onClick={again} type="button">
								{t("tryAgain")}
							</button>
						) : null}
					</p>
				)}
				{talk === undefined ? (
					<p className={styles.quiet}>{t("noChatBench")}</p>
				) : (
					<Ask
						action={t("send")}
						busy={busy}
						disabled={talk.ask === undefined}
						held={held8}
						label={t("askLabel")}
						onSend={send}
						onStop={talk.stop}
						onUnpoint={(part) => setPoints(points.filter((one) => one !== part))}
						placeholder={
							recipe === undefined || onBoard
								? t("hintBoard")
								: points.length > 0
									? t("hintPointed")
									: t("hintBench")
						}
						points={points.map((part) => ({ name: part, label: t("part", part) }))}
					/>
				)}
				{book.last > book.first ? (
					<Versions
						book={book}
						go={(to) => void action.overlap((ctx) => plain.go({ to }, ctx))}
						lines={versions}
					/>
				) : null}
			</footer>
			{pointing ? (
				<Pointing
					onEnd={() => setPointing(false)}
					onPoint={(part, group) => {
						setPoints((all) => (all.includes(part) ? all : [...all.slice(1 - POINTS_MAX), part]));
						setOpen((all) => new Set([...all, group]));
					}}
				/>
			) : null}
		</DropZone>
	);
}

const DOING = { find: "doingFind", make: "doingMake", change: "doingChange" } as const;

/** A skin of the box: to look at and to wear; a change is made on a copy. */
export function BoxBench({ name, recipe, go }: { readonly name: string; readonly recipe: Recipe; readonly go: Go }) {
	const { t } = useMessages(messages);
	const [on, setOn] = useOnApp(recipe);
	const mode = drawn(recipe, useScheme());
	const acts = useActs(undefined, recipe);
	const { files } = useFaces([recipe]);
	const action = useAction();
	return (
		<div className={styles.zone}>
			<Head
				go={go}
				menu={
					<BenchMenu
						onSavePlugin={() => void action.overlap(() => savePlugin(recipe, files))}
						onSaveRecipe={() => saveRecipe(recipe)}
					/>
				}
				name={recipe.name}
			/>
			<Bar
				mode={mode}
				name={recipe.name}
				on={on}
				only={recipe.colors.only}
				pointing={false}
				setOn={setOn}
				skin={name}
			/>
			<div className={styles.body}>
				{recipe.feels === "" ? null : <p className={styles.feels}>{recipe.feels}</p>}
				<Swatches mode={mode} recipe={recipe} />
				<Specimen mode={mode} recipe={recipe} />
				<div className={styles.boxNote}>
					<p>{t("boxNote")}</p>
					<Button
						density="compact"
						hierarchy="secondary"
						onClick={() => acts.copy((copy) => go({ kind: "skin", skin: copy }))}
					>
						{t("changeCopy")}
					</Button>
				</div>
				{acts.error === undefined ? null : <ErrorLine text={acts.error} />}
			</div>
		</div>
	);
}

function Head({
	name,
	onName,
	menu,
	go,
}: {
	readonly name: string;
	readonly onName?: ((name: string) => void) | undefined;
	readonly menu?: React.ReactNode;
	readonly go: Go;
}) {
	const { t } = useMessages(messages);
	const [text, setText] = useState<string>();
	return (
		<header className={styles.head}>
			<IconButton aria-label={t("allSkins")} hierarchy="tertiary" onClick={() => go(SHELF)} title={t("allSkins")}>
				<ChevronLeftIcon />
			</IconButton>
			{onName === undefined ? (
				<h2 className={styles.name}>{name}</h2>
			) : (
				<input
					aria-label={t("name")}
					className={styles.name}
					maxLength={40}
					onBlur={() => {
						const next = text?.trim();
						if (next !== undefined && next !== "" && next !== name) onName(next);
						setText(undefined);
					}}
					onChange={(event) => setText(event.currentTarget.value)}
					onKeyDown={(event) => {
						if (event.key === "Enter") event.currentTarget.blur();
					}}
					spellCheck={false}
					value={text ?? name}
				/>
			)}
			{menu}
		</header>
	);
}

function BenchMenu({
	onSaveRecipe,
	onSavePlugin,
	onCopy,
	onOpenChat,
	onDelete,
}: {
	readonly onSaveRecipe?: (() => void) | undefined;
	readonly onSavePlugin?: (() => void) | undefined;
	readonly onCopy?: (() => void) | undefined;
	readonly onOpenChat?: (() => void) | undefined;
	readonly onDelete?: (() => void) | undefined;
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const item = (label: string, act: (() => void) | undefined) =>
		act === undefined ? null : <Menu.Item onClick={act}>{label}</Menu.Item>;
	return (
		<Menu.Root popup={popup}>
			<Menu.Trigger
				render={
					<IconButton aria-label={t("moreActs")} hierarchy="tertiary">
						<MoreHorizIcon />
					</IconButton>
				}
			/>
			<Menu.Portal>
				<Menu.Positioner align="end" sideOffset={4}>
					<Menu.Popup>
						{item(t("copy"), onCopy)}
						{item(t("saveRecipe"), onSaveRecipe)}
						{item(t("savePlugin"), onSavePlugin)}
						{item(t("openChat"), onOpenChat)}
						{onDelete === undefined ? null : <DeleteItem onDelete={onDelete} />}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

/** Whether the app shows it, in which mode, pointing at a part, and putting it on for good. */
function Bar({
	on,
	setOn,
	mode,
	only,
	skin,
	name,
	pointing,
	onPoint,
}: {
	readonly on: boolean;
	readonly setOn: (on: boolean) => void;
	readonly mode: Mode;
	/** The skin's one mode; the other cannot be shown then. */
	readonly only: Mode | undefined;
	readonly skin: string;
	readonly name: string;
	readonly pointing: boolean;
	readonly onPoint?: (() => void) | undefined;
}) {
	const { t } = useMessages(messages);
	const [, setShown] = usePageSlot(Shown);
	const [worn] = usePreference(Skin);
	const [asking] = usePageSlot(Asking);
	const { wear, takeOff } = useWear();
	const wears = worn === skin || asking?.skin === skin;
	return (
		<div className={styles.bar}>
			<div className={styles.tools}>
				{/* biome-ignore lint/a11y/noLabelWithoutControl: the switch is inside. */}
				<label className={styles.preview} title={t("preview")}>
				<Switch.Root aria-label={t("preview")} checked={on} data-skinner-preview="" onCheckedChange={(next: boolean) => setOn(next)}>
					<Switch.Thumb />
				</Switch.Root>
				<span>{t("preview")}</span>
			</label>
			<SegmentedControl.Root
				aria-label={t("modeLabel")}
				density="compact"
				onValueChange={(next: string[]) => {
					const chosen = next[0];
					if (chosen === "light" || chosen === "dark") setShown(chosen);
				}}
				value={[mode]}
			>
				<SegmentedControl.Item disabled={only === "dark"} value="light">{t("light")}</SegmentedControl.Item>
				<SegmentedControl.Item disabled={only === "light"} value="dark">{t("dark")}</SegmentedControl.Item>
			</SegmentedControl.Root>
			</div>
			<div className={styles.acts}>
			{onPoint === undefined ? null : (
				<Button aria-pressed={pointing} density="compact" hierarchy="tertiary" onClick={onPoint}>
					{t("point")}
				</Button>
			)}
			<Button
				data-skinner-wear=""
				density="compact"
				hierarchy={wears ? "secondary" : "primary"}
				onClick={() => (wears ? takeOff() : wear(skin, name))}
			>
				{wears ? t("takeOff") : t("wear")}
			</Button>
			</div>
		</div>
	);
}

function From({
	refs,
	board,
	canBack,
	onDrop,
}: {
	readonly refs: readonly Ref[];
	readonly board: { readonly shown: boolean; readonly toggle: () => void } | undefined;
	readonly canBack: boolean;
	readonly onDrop: (ref: string) => void;
}) {
	const { t } = useMessages(messages);
	if (refs.length === 0 && (board === undefined || !canBack)) return null;
	return (
		<section className={styles.from}>
			<h3>
				{t("from")}
				{board === undefined || !canBack ? null : (
					<button className={styles.link} onClick={board.toggle} type="button">
						{board.shown ? t("backToSkin") : t("allRefs")}
					</button>
				)}
			</h3>
			{refs.length === 0 ? null : (
				<ul className={styles.refs}>
					{refs.map(({ ref, title, url, thumb }) => {
						const label = title || t("picture");
						const inside = thumb === undefined ? <span>{label}</span> : <img alt={label} src={thumb} />;
						return (
							<li key={ref}>
								{url === undefined ? (
									<span className={styles.ref} title={label}>
										{inside}
									</span>
								) : (
									<a className={styles.ref} href={url} rel="noreferrer" target="_blank" title={label}>
										{inside}
									</a>
								)}
								<button aria-label={t("leaveOut", label)} onClick={() => onDrop(ref)} type="button">
									<CloseSmallIcon />
								</button>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
}

/** Everything that is changed by hand. */
function Hand({
	recipe,
	edit,
	mode,
	open,
	setOpen,
}: {
	readonly recipe: Recipe;
	readonly edit: Edit;
	readonly mode: Mode;
	readonly open: ReadonlySet<Group>;
	readonly setOpen: (change: (open: ReadonlySet<Group>) => ReadonlySet<Group>) => void;
}) {
	const { t } = useMessages(messages);
	const hard = useMemo(() => hardToRead(recipe), [recipe]);
	const { trouble } = useFaces([recipe]);
	return (
		<>
			<div className={styles.three}>
				<Color big edit={edit} key={`ground-${mode}`} label={t("colorPage")} mode={mode} name="ground" />
				<Color big edit={edit} key={`ink-${mode}`} label={t("colorText")} mode={mode} name="ink" />
				<Color big edit={edit} key={`accent-${mode}`} label={t("colorAccent")} mode={mode} name="accent" />
			</div>
			<Specimen mode={mode} recipe={recipe} />
			{hard.length === 0 ? null : (
				<p className={styles.warn} data-skinner-hard="">
					{t("hard", hard[0] ?? "", hard.length - 1)}
				</p>
			)}
			{trouble.map((text) => (
				<p className={styles.warn} key={text}>
					{text}
				</p>
			))}
			<Controls
				edit={edit}
				mode={mode}
				onOpen={(group, next) =>
					setOpen((all) => {
						const now = new Set(all);
						if (next) now.add(group);
						else now.delete(group);
						return now;
					})
				}
				open={open}
			/>
		</>
	);
}

function Swatches({ recipe, mode }: { readonly recipe: Recipe; readonly mode: Mode }) {
	const { t } = useMessages(messages);
	const p = palette(recipe, mode);
	return (
		<div className={styles.three}>
			{(
				[
					["colorPage", p.ground],
					["colorText", p.ink],
					["colorAccent", p.accent],
				] as const
			).map(([label, value]) => (
				<div className={styles.bigColor} key={label}>
					<i style={{ background: value }} />
					<span>{t(label)}</span>
					<code>{value}</code>
				</div>
			))}
		</div>
	);
}

/** The skin's type, in its own colours. */
function Specimen({ recipe, mode }: { readonly recipe: Recipe; readonly mode: Mode }) {
	const { type } = recipe;
	const p = palette(recipe, mode);
	const title = type.title ?? type.sans;
	return (
		<div className={styles.specimen} style={{ background: p.ground, color: p.ink }}>
			<b
				style={{
					fontFamily: stack(title),
					fontWeight: type.titleWeight,
					textTransform: type.caps ? "uppercase" : undefined,
				}}
			>
				{fontName(title)}
			</b>
			<span style={{ fontFamily: stack(type.sans), fontWeight: type.weight, color: p.soft }}>
				{fontName(type.sans)} {type.size} / {type.reading}
			</span>
			<code style={{ fontFamily: stack(type.mono, "mono"), color: p.soft }}>{fontName(type.mono)}</code>
		</div>
	);
}

function Versions({
	book,
	lines,
	go,
}: {
	readonly book: Book;
	readonly lines: readonly { readonly n: number; readonly note: string; readonly by: string; readonly when: number }[];
	readonly go: (to: number) => void;
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	return (
		<div className={styles.versions} data-skinner-versions="">
			<IconButton
				aria-label={t("earlier")}
				disabled={book.at <= book.first}
				hierarchy="tertiary"
				onClick={() => go(book.at - 1)}
			>
				<ChevronLeftIcon />
			</IconButton>
			<Menu.Root popup={popup}>
				<Menu.Trigger
					render={
						<button className={styles.link} type="button">
							{t("version", book.at - book.first + 1, book.last - book.first + 1)}
						</button>
					}
				/>
				<Menu.Portal>
					<Menu.Positioner align="center" sideOffset={6}>
						<Menu.Popup className={styles.lines}>
							{lines.map(({ n, note, by, when }) => (
								<Menu.Item data-now={n === book.at ? "" : undefined} key={n} onClick={() => go(n)}>
									<span className={styles.line}>
										<b>{note || t("version", n - book.first + 1, book.last - book.first + 1)}</b>
										<small>
											{by === "agent" ? t("byAgent") : t("byYou")}, <TimeAgo at={when as never} />
										</small>
									</span>
								</Menu.Item>
							))}
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			<IconButton
				aria-label={t("later")}
				disabled={book.at >= book.last}
				hierarchy="tertiary"
				onClick={() => go(book.at + 1)}
			>
				<ChevronRightIcon />
			</IconButton>
		</div>
	);
}
