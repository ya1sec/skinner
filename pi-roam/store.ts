// The skins on the server: one row a skin, one a version, one a large picture. It checks no caller; what admits a person
// or a session is `server.ts`. Every recipe in here went through `normalize`, so whatever reads one can draw it.

import {
	and,
	arr,
	bool,
	EpochMs,
	epochNow,
	eq,
	type FacetHost,
	gt,
	int,
	invalid,
	json,
	method,
	obj,
	opt,
	PersonId,
	type PiRoamPrincipal,
	queries,
	query,
	SessionId,
	str,
	type Tx,
	uuidv7,
} from "@earendil-works/pi-roam/v1";
import {
	By,
	Changed,
	Found,
	Json,
	Measured,
	NewRef,
	Ref,
	REFS_MAX,
	SKINS_MAX,
	SkinId,
	VERSIONS_MAX,
	VersionLine,
} from "./contract.ts";
import { normalize } from "./engine/modes.ts";
import { merge } from "./merge.ts";
import { messages } from "./messages.ts";
import { skinnerPlugin } from "./plugin.ts";

/** Beside no session. */
export const NOWHERE = "" as SessionId;
/** Made by the agents, and nobody's yet. */
export const NOBODY = "" as PersonId;

/** A skin's id in a column: columns hold text, and what a caller may send is `SkinId`'s to say. */
const Id = str<SkinId>();

const Row = {
	skin: Id,
	person: PersonId,
	session: SessionId,
	words: str(),
	name: str(),
	recipe: json(Json, { version: 1 }),
	note: str(),
	by: json(By, { version: 1 }),
	at: int(),
	refs: json(arr(Ref), { version: 1 }),
	found: json(arr(Found), { version: 1 }),
	measured: json(arr(Measured), { version: 1 }),
	madeAt: EpochMs,
	touchedAt: EpochMs,
	openedAt: EpochMs,
};

/** One row a skin. `recipe`, `name`, `note` and `by` are its shown version's, so a list reads one table. */
const Skins = skinnerPlugin.table("skins", {
	version: 1,
	columns: Row,
	key: ["skin"],
	indexes: { by_person: ["person", "touchedAt"], by_session: ["session", "openedAt"] },
});

/** One row a version, never changed once written. */
const Versions = skinnerPlugin.table("versions", {
	version: 1,
	columns: {
		skin: Id,
		n: int(),
		recipe: json(Json, { version: 1 }),
		note: str(),
		by: json(By, { version: 1 }),
		when: EpochMs,
	},
	key: ["skin", "n"],
});

/** One row a large picture, a JPEG in base64: read for the agents only. */
const Pictures = skinnerPlugin.table("pictures", {
	version: 1,
	columns: { skin: Id, ref: str(), data: str() },
	key: ["skin", "ref"],
});

const Whole = obj({
	...Row,
	recipe: Json,
	refs: arr(Ref),
	found: arr(Found),
	measured: arr(Measured),
	by: By,
});

export const SkinnerStore = skinnerPlugin.local("store", {
	version: 1,
	params: {},
	members: {
		skins: queries(Whole, {
			one: obj({ skin: SkinId }),
			ofPerson: obj({ person: PersonId }),
			inSession: obj({ session: SessionId }),
		}),
		versions: queries(VersionLine, { of: obj({ skin: SkinId }) }),
		make: method(
			obj({
				person: PersonId,
				session: SessionId,
				words: str(),
				recipe: opt(Json),
				note: str(),
				by: By,
			}),
			obj({ skin: SkinId }),
		),
		copy: method(obj({ skin: SkinId, name: str() }), obj({ skin: SkinId })),
		change: method(obj({ skin: SkinId, patch: Json, note: str(), by: By }), Changed),
		go: method(obj({ skin: SkinId, to: int() })),
		addRefs: method(obj({ skin: SkinId, refs: arr(NewRef) })),
		dropRef: method(obj({ skin: SkinId, ref: str() })),
		offer: method(obj({ skin: SkinId, found: arr(Found) })),
		keep: method(obj({ skin: SkinId, image: str(), kept: bool() })),
		setMeasured: method(obj({ skin: SkinId, measured: arr(Measured) })),
		open: method(obj({ skin: SkinId, session: SessionId })),
		take: method(obj({ skin: SkinId, session: SessionId, person: PersonId })),
		read: method(obj({ skin: SkinId }), Whole),
		readOpen: method(obj({ session: SessionId }), arr(Whole)),
		pictures: method(obj({ skin: SkinId }), arr(str())),
		picture: method(obj({ skin: SkinId, ref: str() }), arr(str())),
		remove: method(obj({ skin: SkinId })),
		forgetSession: method(obj({ session: SessionId })),
		forgetPersons: method(obj({ persons: arr(PersonId) })),
	},
});

const gone = () => invalid("args", "skinner: there is no such skin", { message: messages.message("gone") });

/** Anything as a complete recipe, or a refusal in words both a person and an agent can act on. */
function whole(input: unknown) {
	try {
		return normalize(input);
	} catch (error) {
		throw invalid("args", `skinner: ${error instanceof Error ? error.message : "that is not a recipe"}`, {
			message: messages.message("notRecipe"),
		});
	}
}

export function serveStore(host: FacetHost<PiRoamPrincipal>): void {
	host.serve(SkinnerStore, (_params, self) => {
		const skins = self.table(Skins);
		const versions = self.table(Versions);
		const pictures = self.table(Pictures);

		const need = async (tx: Tx, skin: SkinId) => {
			const row = await tx.get(skins, { skin });
			if (row === undefined) throw gone();
			return row;
		};
		const newest = async (tx: Tx, skin: SkinId) => (await tx.page(versions, newestFirst(skin), 1)).items[0]?.n ?? 0;

		return {
			skins: self.queries(
				skins,
				{ map: (row) => row, reads: Object.keys(Row) as (keyof typeof Row)[] },
				{
					// The key.
					one: ({ skin }: { skin: SkinId }) => query(Skins).where((row) => eq(row.skin, skin)),
					// `by_person`, the last touched first.
					ofPerson: ({ person }: { person: PersonId }) =>
						query(Skins)
							.where((row) => eq(row.person, person))
							.orderBy((row) => row.touchedAt, "desc"),
					// `by_session`, the last opened first.
					inSession: ({ session }: { session: SessionId }) => openIn(session),
				},
			),
			versions: self.queries(
				versions,
				{ map: ({ n, note, by, when }) => ({ n, note, by, when }), reads: ["n", "note", "by", "when"] },
				// The key: the skin fixed, its versions the newest first.
				{ of: ({ skin }: { skin: SkinId }) => newestFirst(skin) },
			),
			make: ({ person, session, words, recipe, note, by }, ctx) => {
				const made = recipe === undefined ? undefined : whole(recipe).recipe;
				return self.tx(async (tx) => {
					const has = await tx.page(skins, query(Skins).where((row) => eq(row.person, person)), SKINS_MAX);
					if (has.items.length >= SKINS_MAX) {
						// A person is told. Of the ones agents made and nobody opened, the oldest makes room
						const oldest = has.items.toSorted((a, b) => a.touchedAt - b.touchedAt)[0];
						if (person !== NOBODY || oldest === undefined)
							throw invalid("args", "skinner: too many skins", { message: messages.message("tooMany") });
						clear(tx, oldest.skin);
					}
					const skin = uuidv7() as SkinId;
					const now = epochNow();
					tx.put(skins, {
						skin,
						person,
						session,
						words,
						name: made?.name ?? "",
						recipe: made ?? null,
						note,
						by,
						at: made === undefined ? 0 : 1,
						refs: [],
						found: [],
						measured: [],
						madeAt: now,
						touchedAt: now,
						openedAt: now,
					});
					if (made !== undefined) tx.put(versions, { skin, n: 1, recipe: made, note, by, when: now });
					return { skin };
				}, ctx);
			},
			copy: ({ skin: from, name }, ctx) =>
				self.tx(async (tx) => {
					const row = await need(tx, from);
					const skin = uuidv7() as SkinId;
					const now = epochNow();
					const recipe = row.recipe === null ? null : whole({ ...(row.recipe as object), name }).recipe;
					tx.put(skins, {
						...row,
						skin,
						recipe,
						name: recipe?.name ?? "",
						at: recipe === null ? 0 : 1,
						madeAt: now,
						touchedAt: now,
						openedAt: now,
					});
					if (recipe !== null)
						tx.put(versions, { skin, n: 1, recipe, note: row.note, by: row.by, when: now });
					for (const { ref } of row.refs) {
						const picture = await tx.get(pictures, { skin: from, ref });
						if (picture !== undefined) tx.put(pictures, { ...picture, skin });
					}
					return { skin };
				}, ctx),
			change: ({ skin, patch, note, by }, ctx) =>
				self.tx(async (tx) => {
					const row = await need(tx, skin);
					const { recipe, notes } = whole(merge(row.recipe, patch));
					if (row.recipe !== null && JSON.stringify(row.recipe) === JSON.stringify(recipe))
						return { version: row.at, notes: [...notes], same: true };
					const last = await newest(tx, skin);
					const n = row.at + 1;
					const now = epochNow();
					// A change made on an earlier version leaves the later ones behind, as with undo
					for (let old = n + 1; old <= last; old++) tx.delete(versions, { skin, n: old });
					tx.put(versions, { skin, n, recipe, note, by, when: now });
					if (n > VERSIONS_MAX) tx.delete(versions, { skin, n: n - VERSIONS_MAX });
					tx.update(skins, { skin }, { recipe, name: recipe.name, note, by, at: n, touchedAt: now });
					return { version: n, notes: [...notes], same: false };
				}, ctx),
			go: ({ skin, to }, ctx) =>
				self.tx(async (tx) => {
					await need(tx, skin);
					const version = await tx.get(versions, { skin, n: to });
					if (version === undefined) return null;
					const { recipe, note, by } = version;
					// Checked again: an older version may be from before a rule of `normalize`
					const now = whole(recipe).recipe;
					tx.update(skins, { skin }, { recipe: now, name: now.name, note, by, at: to, touchedAt: epochNow() });
					return null;
				}, ctx),
			addRefs: ({ skin, refs }, ctx) =>
				self.tx(async (tx) => {
					const row = await need(tx, skin);
					const added = refs.map(({ picture: _, ...ref }) => ref);
					const all = [...row.refs.filter((old) => !added.some((next) => next.ref === old.ref)), ...added];
					const kept = all.slice(-REFS_MAX);
					for (const { ref } of all.slice(0, -REFS_MAX)) tx.delete(pictures, { skin, ref });
					for (const { ref, picture } of refs)
						if (picture !== undefined) tx.put(pictures, { skin, ref, data: picture });
					tx.update(skins, { skin }, { refs: kept, touchedAt: epochNow() });
					return null;
				}, ctx),
			dropRef: ({ skin, ref }, ctx) =>
				self.tx(async (tx) => {
					const row = await need(tx, skin);
					tx.delete(pictures, { skin, ref });
					tx.update(skins, { skin }, { refs: row.refs.filter((old) => old.ref !== ref) });
					return null;
				}, ctx),
			offer: ({ skin, found }, ctx) =>
				self.tx(async (tx) => {
					const row = await need(tx, skin);
					// The kept ones stay, also when they are offered again; the rest make room for the new
					const kept = row.found.filter((old) => old.kept);
					const fresh = found.filter((next) => !kept.some((old) => old.image === next.image));
					tx.update(skins, { skin }, { found: [...kept, ...fresh].slice(0, 36), touchedAt: epochNow() });
					return null;
				}, ctx),
			keep: ({ skin, image, kept }, ctx) =>
				self.tx(async (tx) => {
					const row = await need(tx, skin);
					const found = row.found.map((one) => (one.image === image ? { ...one, kept } : one));
					tx.update(skins, { skin }, { found });
					return null;
				}, ctx),
			setMeasured: ({ skin, measured }, ctx) =>
				self.tx(async (tx) => {
					await need(tx, skin);
					tx.update(skins, { skin }, { measured });
					return null;
				}, ctx),
			open: ({ skin, session }, ctx) =>
				self.tx(async (tx) => {
					await need(tx, skin);
					tx.update(skins, { skin }, { session, openedAt: epochNow() });
					return null;
				}, ctx),
			take: ({ skin, session, person }, ctx) =>
				self.tx(async (tx) => {
					const row = await need(tx, skin);
					if (row.person === person) return null;
					if (row.person !== NOBODY || row.session !== session) throw gone();
					tx.update(skins, { skin }, { person, openedAt: epochNow() });
					return null;
				}, ctx),
			read: ({ skin }, ctx) => self.tx((tx) => need(tx, skin), ctx),
			readOpen: ({ session }, ctx) =>
				self.tx(async (tx) => [...(await tx.page(skins, openIn(session), 1)).items], ctx),
			pictures: ({ skin }, ctx) =>
				self.tx(async (tx) => {
					const rows = await tx.page(pictures, query(Pictures).where((row) => eq(row.skin, skin)), REFS_MAX + 1);
					return rows.items.map(({ ref }) => ref);
				}, ctx),
			picture: ({ skin, ref }, ctx) =>
				self.tx(async (tx) => {
					const row = await tx.get(pictures, { skin, ref });
					return row === undefined ? [] : [row.data];
				}, ctx),
			remove: ({ skin }, ctx) =>
				self.tx(async (tx) => {
					clear(tx, skin);
					return null;
				}, ctx),
			forgetSession: ({ session }, ctx) =>
				self.tx(async (tx) => {
					const made = await tx.page(skins, openIn(session), SKINS_MAX);
					for (const { skin, person } of made.items) if (person === NOBODY) clear(tx, skin);
					tx.updateWhere(skins, (row) => eq(row.session, session), { session: NOWHERE });
					return null;
				}, ctx),
			forgetPersons: ({ persons }, ctx) =>
				self.tx(async (tx) => {
					for (const person of persons) {
						const has = await tx.page(skins, query(Skins).where((row) => eq(row.person, person)), SKINS_MAX);
						for (const { skin } of has.items) clear(tx, skin);
					}
					return null;
				}, ctx),
		};

		function clear(tx: Tx, skin: SkinId) {
			tx.delete(skins, { skin });
			tx.deleteWhere(versions, (row) => eq(row.skin, skin));
			tx.deleteWhere(pictures, (row) => eq(row.skin, skin));
		}
	});
}

const newestFirst = (skin: SkinId) =>
	query(Versions)
		.where((row) => eq(row.skin, skin))
		.orderBy((row) => row.n, "desc");

const openIn = (session: SessionId) =>
	query(Skins)
		.where((row) => and(eq(row.session, session), gt(row.openedAt, 0 as EpochMs)))
		.orderBy((row) => row.openedAt, "desc");
