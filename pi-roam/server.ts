// The server's half: the person's choice of skin, their skins, what the agents beside them may do, and the head script
// that draws the last skin before the first paint.

import { createHash } from "node:crypto";
import {
	allow,
	type Context,
	type Ctx,
	constant,
	contribute,
	defineFacet,
	deny,
	type FacetHost,
	forbidden,
	invalid,
	isChordError,
	type PersonId,
	type PiRoamPrincipal,
	type Reference,
	type SessionId,
} from "@earendil-works/pi-roam/v1";
import { switchesValue } from "@earendil-works/pi-roam/v1/harness";
import {
	callerKey,
	Http,
	PageHeadScripts,
	PersonsRemoved,
	ServerRuntime,
	SessionAccess,
} from "@earendil-works/pi-roam/v1/server";
import { serveToolSwitches } from "@earendil-works/pi-roam/v1/server/harness";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { SessionRemoved } from "@earendil-works/pi-roam/v1/server/sessions";
import { SignIns } from "@earendil-works/pi-roam/v1/server/sign-in";
import { join } from "node:path";
import {
	type Book,
	type Brief,
	MySkins,
	SKINNER_SWITCHES,
	SKINS_MAX,
	SkinBook,
	type SkinId,
	SkinnerToolsKind,
	SkinsHere,
	VERSIONS_MAX,
} from "./contract.ts";
import { hardToRead, normalize } from "./engine/modes.ts";
import { messages } from "./messages.ts";
import { font, picture } from "./outside.ts";
import { skinnerPlugin } from "./plugin.ts";
import { Skin } from "./preferences.ts";
import { HEAD_SCRIPT } from "./remembered.ts";
import { NOBODY, NOWHERE, SkinnerStore, serveStore } from "./store.ts";

const Switches = skinnerPlugin.thingValue(SkinnerToolsKind, "switches", switchesValue(SKINNER_SWITCHES));

type Row = Awaited<ReturnType<Reference<typeof SkinnerStore>["read"]>>;

const PICTURES = `/x/${skinnerPlugin.name}/picture`;
const nameOf = (address: string) => createHash("sha256").update(address).digest("hex");
const folderOf = (runtime: ServerRuntime) => join(runtime.cacheDir, skinnerPlugin.name);

export default defineFacet((host, self) => {
	self.contribute(Preferences, [Skin]);
	self.contribute(PageHeadScripts, { source: HEAD_SCRIPT, when: "always" });
	serveStore(host);
	serveToolSwitches(host, SkinnerToolsKind, SKINNER_SWITCHES, Switches);
	serveMine(host);
	serveBook(host);
	serveHere(host);
	servePictures(host);
	contribute(host, skinnerPlugin.id("forget"), (part) => {
		const store = part.get(SkinnerStore, {});
		part.contribute(SessionRemoved, async (session, ctx) => {
			await store.forgetSession({ session }, ctx);
		});
		part.contribute(PersonsRemoved, async (persons, ctx) => {
			await store.forgetPersons({ persons: [...persons] }, ctx);
		});
	});
});

const NEVER = new AbortController().signal;
const signalOf = (ctx: Context): AbortSignal => ctx.abortSignal ?? NEVER;

const PEOPLE_ONLY = deny("skinner: a skin is a person's");

/** Whether the caller is let in on `session`: a skin is opened beside no one else's chat. */
async function letIn(session: SessionId, ctx: Ctx<PiRoamPrincipal>): Promise<void> {
	if (ctx.principal === undefined) throw forbidden("skinner: no access to this session");
	const access = await ctx.get(SessionAccess, { session, callerKey: callerKey(ctx.principal) });
	if (access.answer.value === null) throw forbidden("skinner: no access to this session");
}

/** The signed-in person's shelf. */
function serveMine(host: FacetHost<PiRoamPrincipal>): void {
	host.serve(
		MySkins,
		(_params, _principal, { person }, self) => {
			const store = self.get(SkinnerStore, {});
			const runtime = self.registry(ServerRuntime);
			const rows = self.liveQuery(store.skins.ofPerson, { person }, { first: SKINS_MAX });
			return {
				skins: self.derive([rows], ([{ rows }]) =>
					rows.map(({ skin, name, recipe, session, touchedAt, words }) => ({
						skin,
						name: name || words.slice(0, 40),
						recipe,
						session: session === NOWHERE ? null : session,
						touchedAt,
					})),
				),
				make: async ({ words, recipe, note, session }, ctx) => {
					if (session !== undefined) await letIn(session, ctx);
					return store.make(
						{
							person,
							session: session ?? NOWHERE,
							words: words ?? "",
							...(recipe === undefined ? {} : { recipe }),
							note: note ?? "",
							by: "you",
						},
						ctx,
					);
				},
				copy: async ({ skin, name }, ctx) => {
					await own(store, skin, person, ctx);
					return store.copy({ skin, name }, ctx);
				},
				remove: async ({ skin }, ctx) => {
					await own(store, skin, person, ctx);
					return store.remove({ skin }, ctx);
				},
				take: async ({ skin, session }, ctx) => {
					await letIn(session, ctx);
					return store.take({ skin, session, person }, ctx);
				},
				font: async ({ family }, ctx) => {
					try {
						return await font(folderOf(runtime.value), family, signalOf(ctx));
					} catch {
						throw invalid("args", `skinner: ${family} could not be fetched`, {
							message: messages.message("noFont", family),
						});
					}
				},
			};
		},
		{
			admit: (_params, principal) =>
				constant(principal.kind === "person" ? allow({ person: principal.person }) : PEOPLE_ONLY),
		},
	);
}

/** Refuses a skin that is not `person`'s, in the words of one that is not there. */
async function own(
	store: Reference<typeof SkinnerStore>,
	skin: SkinId,
	person: PersonId,
	ctx: Ctx<PiRoamPrincipal>,
): Promise<Row> {
	const row = await store.read({ skin }, ctx);
	if (row.person !== person) throw invalid("args", "skinner: there is no such skin", { message: messages.message("gone") });
	return row;
}

/** One skin, for the person it belongs to and nobody else. */
function serveBook(host: FacetHost<PiRoamPrincipal>): void {
	host.serve(
		SkinBook,
		({ skin }, principal, _admitted, self) => {
			const store = self.get(SkinnerStore, {});
			const signIns = self.get(SignIns, {});
			const rows = self.liveQuery(store.skins.one, { skin }, { first: 1 });
			const versions = self.liveQuery(store.versions.of, { skin }, { first: VERSIONS_MAX });
			const signIn = principal?.kind === "person" ? principal.signIn : undefined;
			return {
				book: self.derive([rows, versions], ([{ rows }, { rows: lines }]) => bookOf(skin, rows[0], lines)),
				versions: self.derive([versions], ([{ rows }]) => rows),
				change: ({ patch, note }, ctx) => store.change({ skin, patch, note, by: "you" }, ctx),
				go: ({ to }, ctx) => store.go({ skin, to }, ctx),
				addRefs: ({ refs }, ctx) => store.addRefs({ skin, refs }, ctx),
				dropRef: ({ ref }, ctx) => store.dropRef({ skin, ref }, ctx),
				keep: ({ image, kept }, ctx) => store.keep({ skin, image, kept }, ctx),
				setMeasured: ({ measured }, ctx) => store.setMeasured({ skin, measured }, ctx),
				pictureAt: async ({ image }, ctx) => {
					if (signIn === undefined)
						throw forbidden("skinner: a picture needs a sign-in", { message: messages.message("noPicture") });
					return { url: (await signIns.urlToken({ signIn, path: `${PICTURES}/${skin}/${nameOf(image)}` }, ctx)).url };
				},
				open: async ({ session }, ctx) => {
					await letIn(session, ctx);
					return store.open({ skin, session }, ctx);
				},
			};
		},
		{
			admit: ({ skin }, principal, self) => {
				if (principal.kind !== "person") return constant(PEOPLE_ONLY);
				const { person } = principal;
				const rows = self.liveQuery(self.get(SkinnerStore, {}).skins.one, { skin }, { first: 1 });
				return self.derive([rows], ([{ rows }]) =>
					rows[0]?.person === person ? allow({ person }) : deny("skinner: not one of this person's skins"),
				);
			},
		},
	);
}

const NO_BOOK = { name: "", words: "", session: null, recipe: null, at: 0, first: 0, last: 0, note: "", by: "you" } as const;

function bookOf(skin: SkinId, row: Row | undefined, lines: readonly { readonly n: number }[]): Book {
	if (row === undefined) return { ...NO_BOOK, skin, refs: [], found: [], measured: [] };
	const { name, words, session, recipe, at, note, by, refs, found, measured } = row;
	return {
		skin,
		name,
		words,
		session: session === NOWHERE ? null : session,
		recipe,
		at,
		first: lines.at(-1)?.n ?? at,
		last: lines[0]?.n ?? at,
		note,
		by,
		refs,
		found,
		measured,
	};
}

/** The skins open beside a session, for that session's agents. They read and change; putting one on is a person's. */
function serveHere(host: FacetHost<PiRoamPrincipal>): void {
	host.serve(
		SkinsHere,
		(_params, _principal, { session }, self) => {
			const store = self.get(SkinnerStore, {});
			const runtime = self.registry(ServerRuntime);
			const open = self.liveQuery(store.skins.inSession, { session }, { first: 1 });
			const find = async (skin: SkinId | undefined, ctx: Ctx<PiRoamPrincipal>): Promise<Row | undefined> => {
				if (skin === undefined) return (await store.readOpen({ session }, ctx))[0];
				const row = await store.read({ skin }, ctx);
				if (row.session !== session)
					throw forbidden("skinner: that skin is not open beside this session; a person opens it in the Skinner panel");
				return row;
			};
			return {
				open: self.derive([open], ([{ rows }]) =>
					rows[0] === undefined ? null : { skin: rows[0].skin, name: rows[0].name },
				),
				read: async ({ skin }, ctx) => {
					const row = await find(skin, ctx);
					return row === undefined ? null : brief(row, await store.pictures({ skin: row.skin }, ctx));
				},
				save: async ({ skin, recipe, note }, ctx) => {
					const row = await find(skin, ctx);
					if (row === undefined) {
						const { recipe: made, notes } = checked(recipe);
						const started = await store.make(
							{ person: NOBODY, session, words: "", recipe: made, note, by: "agent" },
							ctx,
						);
						return { ...started, version: 1, same: false, corrected: [...notes], hardToRead: [...hardToRead(made)] };
					}
					const { version, notes, same } = await store.change({ skin: row.skin, patch: recipe, note, by: "agent" }, ctx);
					const now = await store.read({ skin: row.skin }, ctx);
					return { skin: row.skin, version, same, corrected: notes, hardToRead: [...hardToRead(checked(now.recipe).recipe)] };
				},
				offer: async ({ skin, references }, ctx) => {
					const row = await find(skin, ctx);
					if (row === undefined)
						throw invalid("args", "skinner: no skin is open beside this session; a person opens the Skinner panel first");
					// Loaded once here, so what does not load is told now and never shown as a hole
					const tried = await Promise.all(
						references.map(async (one) => {
							try {
								await picture(folderOf(runtime.value), one.image, signalOf(ctx));
								return { one };
							} catch (error) {
								return { one, why: error instanceof Error ? error.message : "it did not load" };
							}
						}),
					);
					const shown = tried.filter((each) => each.why === undefined);
					await store.offer({ skin: row.skin, found: shown.map(({ one }) => ({ ...one, kept: false })) }, ctx);
					return {
						skin: row.skin,
						shown: shown.length,
						lost: tried.flatMap(({ one, why }) => (why === undefined ? [] : [`${one.title} (${one.image}): ${why}`])),
					};
				},
				picture: async ({ skin, ref }, ctx) => {
					const row = await find(skin, ctx);
					const [data] = await store.picture({ skin, ref }, ctx);
					const title = row?.refs.find((one) => one.ref === ref)?.title;
					return data === undefined || title === undefined ? null : { title, data };
				},
			};
		},
		{
			admit: (_params, principal) =>
				constant(
					principal.kind === "worker" ? allow({ session: principal.session }) : deny("skinner: a session's agents only"),
				),
		},
	);
}

function checked(recipe: unknown) {
	try {
		return normalize(recipe);
	} catch (error) {
		throw invalid("args", `skinner: ${error instanceof Error ? error.message : "that is not a recipe"}`);
	}
}

function brief(row: Row, pictures: readonly string[]): Brief {
	return {
		skin: row.skin,
		name: row.name,
		words: row.words,
		version: row.at,
		recipe: row.recipe,
		refs: row.refs.map(({ ref, kind, title, url, why }) => ({
			ref,
			kind,
			title,
			picture: pictures.includes(ref),
			...(url === undefined ? {} : { url }),
			...(why === undefined ? {} : { why }),
		})),
		measured: row.measured,
		found: row.found.map(({ title, url, kept }) => ({ title, url, kept })),
		hardToRead: row.recipe === null ? [] : [...hardToRead(checked(row.recipe).recipe)],
	};
}

/** Found pictures, to the person whose skin they were found for, and only those that were. */
function servePictures(host: FacetHost<PiRoamPrincipal>): void {
	contribute(host, skinnerPlugin.id("pictures"), (self) => {
		const runtime = self.registry(ServerRuntime);
		self.contribute(Http, {
			// A skin's own font travels inside its stylesheet; a found picture is shown from bytes the page fetched
			csp: { "font-src": ["data:"], "img-src": ["blob:"] },
			routes: {
				[`GET ${PICTURES}/:skin/:name`]: {
					handler: async (request, ctx) => {
						let book: Reference<typeof SkinBook>;
						try {
							book = await (ctx as Ctx<PiRoamPrincipal>).get(SkinBook, { skin: request.params.skin as SkinId });
						} catch (error) {
							if (isChordError(error)) return { kind: "error", status: error.code === "forbidden" ? 403 : 400 };
							throw error;
						}
						try {
							const found = book.book.value.found.find(({ image }) => nameOf(image) === request.params.name);
							if (found === undefined) return { kind: "error", status: 404 };
							const { type, bytes } = await picture(folderOf(runtime.value), found.image, signalOf(ctx));
							return {
								kind: "bytes",
								mime: type,
								size: bytes.length,
								inline: true,
								read: async (offset, length) => bytes.subarray(offset, offset + length),
							};
						} catch (error) {
							if (isChordError(error)) throw error;
							return { kind: "error", status: 404 };
						} finally {
							book.release();
						}
					},
				},
			},
		});
	});
}
