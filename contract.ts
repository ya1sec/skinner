// What Skinner keeps and who reaches it. A person's skins are theirs alone (`MySkins`, `SkinBook`). The agents of a
// session reach only skins their person opened beside that session's chat (`SkinsHere`): they can change such a skin,
// never put one on.

import {
	arr,
	type Brand,
	bool,
	described,
	EpochMs,
	int,
	type JsonValue,
	method,
	num,
	nul,
	obj,
	oneOf,
	opt,
	PersonId,
	type Schema,
	Server,
	SessionId,
	type Static,
	str,
	union,
	unknown,
	whileFollowed,
} from "@earendil-works/pi-roam/v1";
import { toolSwitches } from "@earendil-works/pi-roam/v1/harness";
import { defineMentionType } from "@earendil-works/pi-roam/v1/mentions";
import { skinnerPlugin } from "./plugin.ts";

/** A skin's id. */
export type SkinId = Brand<string, "ya1sec.skinner.skin">;
export const SkinId = str<SkinId>({ min: 1, max: 64, pattern: "^[0-9a-f-]+$" });

/** How many versions of a skin are kept; the oldest go first. */
export const VERSIONS_MAX = 60;
/** How many pictures and links a skin is made from. */
export const REFS_MAX = 12;
/** How many skins one person keeps. */
export const SKINS_MAX = 200;
/** The largest picture kept for the agents, in characters of base64 (about 600 KB of JPEG). */
export const PICTURE_MAX = 800_000;
const THUMB_MAX = 90_000;

const Address = str({ min: 1, max: 2_000, pattern: "^https://" });
const Hex = str({ pattern: "^#[0-9a-fA-F]{6}$" });

const refFields = {
	ref: str({ min: 1, max: 80 }),
	kind: oneOf("picture", "link"),
	title: str({ max: 200 }),
	url: opt(Address),
	why: opt(str({ max: 400 })),
	thumb: opt(str({ max: THUMB_MAX, pattern: "^data:image/(webp|jpeg|png);base64," })),
};

/** A recipe on its way: any JSON. Only `normalize` says whether it is one. */
export const Json = unknown() as Schema<JsonValue>;

/** A picture or a link a skin is made from. The picture shown is a small copy; the agents get the large one. */
export const Ref = obj(refFields);
export type Ref = Static<typeof Ref>;

/** A reference as the page adds it: with the large picture, a JPEG in base64. */
export const NewRef = obj({ ...refFields, picture: opt(str({ max: PICTURE_MAX, pattern: "^[A-Za-z0-9+/=]+$" })) });
export type NewRef = Static<typeof NewRef>;

/** A reference the agents found, to keep or pass over. */
export const Found = obj({
	title: str({ max: 200 }),
	url: Address,
	image: Address,
	why: str({ max: 400 }),
	kept: bool(),
});
export type Found = Static<typeof Found>;

/** A colour measured in the pictures, and how much of them it covers. */
export const Measured = obj({ hex: Hex, share: num({ min: 0, max: 1 }) });
export type Measured = Static<typeof Measured>;

/** Who made a version. */
export const By = oneOf("you", "agent");
export type By = Static<typeof By>;

/** A skin on the shelf. `recipe` is `null` until there is a first version. */
export const ShelfRow = obj({
	skin: SkinId,
	name: str(),
	recipe: Json,
	session: union([SessionId, nul()]),
	touchedAt: EpochMs,
});
export type ShelfRow = Static<typeof ShelfRow>;

/** A skin on the bench: the version shown, where it stands among the others, and what it is made from. */
export const Book = obj({
	skin: SkinId,
	name: str(),
	words: str(),
	session: union([SessionId, nul()]),
	recipe: Json,
	at: int(),
	first: int(),
	last: int(),
	note: str(),
	by: By,
	refs: arr(Ref),
	found: arr(Found),
	measured: arr(Measured),
});
export type Book = Static<typeof Book>;

/** One version, for the list of them. */
export const VersionLine = obj({ n: int(), note: str(), by: By, when: EpochMs });
export type VersionLine = Static<typeof VersionLine>;

/** What a change came to: what was corrected on the way in, and whether anything is different at all. */
export const Changed = obj({ version: int(), notes: arr(str()), same: bool() });
export type Changed = Static<typeof Changed>;

const Note = str({ max: 400 });

/** One file of a font: a weight of one alphabet, as woff2 in base64. */
export const Face = obj({ weight: str(), style: str(), range: str(), data: str() });
export type Face = Static<typeof Face>;

/** The signed-in person's skins. */
export const MySkins = skinnerPlugin.remote("mine", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({ person: PersonId }),
	state: { skins: arr(ShelfRow) },
	methods: {
		/** Starts a skin: from words, from a whole recipe, or from both. */
		make: method(
			obj({ words: opt(str({ max: 2_000 })), recipe: opt(Json), note: opt(Note), session: opt(SessionId) }),
			obj({ skin: SkinId }),
		),
		copy: method(obj({ skin: SkinId, name: str({ min: 1, max: 40 }) }), obj({ skin: SkinId })),
		remove: method(obj({ skin: SkinId })),
		/** Takes a skin the agents made in one of this person's sessions, where nobody had one open. */
		take: method(obj({ skin: SkinId, session: SessionId })),
		/** The files of a font a recipe names, kept on this machine after the first time. */
		font: method(obj({ family: str({ min: 1, max: 40, pattern: "^[A-Za-z0-9][A-Za-z0-9 -]*$" }) }), arr(Face)),
	},
});

/** One of the signed-in person's skins, open. */
export const SkinBook = skinnerPlugin.remote("book", {
	version: 1,
	params: { skin: SkinId },
	hostAddress: () => Server(),
	admission: obj({ person: PersonId }),
	state: { book: Book, versions: whileFollowed(arr(VersionLine)) },
	methods: {
		/** A new version from the fields that change (`null` puts one back to being worked out). */
		change: method(obj({ patch: Json, note: Note }), Changed),
		/** Shows another version; the next change goes on from it. */
		go: method(obj({ to: int() })),
		addRefs: method(obj({ refs: arr(NewRef, { max: 1 }) })),
		dropRef: method(obj({ ref: str({ max: 80 }) })),
		keep: method(obj({ image: Address, kept: bool() })),
		/** An address this page may load a found picture from, once. */
		pictureAt: method(obj({ image: Address }), obj({ url: str() })),
		setMeasured: method(obj({ measured: arr(Measured, { max: 12 }) })),
		/** Opens it beside a session's chat, so that session's agents can work on it. */
		open: method(obj({ session: SessionId })),
	},
});

/** A reference as the agents offer it. */
export const Offer = obj({
	title: described(str({ min: 1, max: 200 }), "What it is, as a person would name it."),
	url: described(Address, "The page it is on (https)."),
	image: described(Address, "The picture itself (https), a direct address that loads."),
	why: described(str({ max: 400 }), "What a skin could take from it, in a few words."),
});

/** What the agents read of a skin. */
export const Brief = obj({
	skin: SkinId,
	name: str(),
	words: str(),
	version: int(),
	recipe: Json,
	refs: arr(
		obj({ ref: str(), kind: oneOf("picture", "link"), title: str(), url: opt(str()), why: opt(str()), picture: bool() }),
	),
	measured: arr(Measured),
	found: arr(obj({ title: str(), url: str(), kept: bool() })),
	hardToRead: arr(str()),
});
export type Brief = Static<typeof Brief>;

/** What the agents hear back of a version they saved. */
export const Saved = obj({
	skin: SkinId,
	version: int(),
	same: described(bool(), "True when nothing is different from the version before."),
	corrected: described(arr(str()), "Fields that were out of range or unusable, and what was done."),
	hardToRead: described(arr(str()), "Text that misses its contrast. Fix these before you answer."),
});

/** The skins open beside a session's chat, for that session's agents. */
export const SkinsHere = skinnerPlugin.remote("here", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({ session: SessionId }),
	state: { open: union([nul(), obj({ skin: SkinId, name: str() })]) },
	methods: {
		read: method(obj({ skin: opt(SkinId) }), union([nul(), Brief])),
		save: method(obj({ skin: opt(SkinId), recipe: Json, note: Note }), Saved),
		offer: method(
			obj({ skin: opt(SkinId), references: arr(Offer, { min: 1, max: 24 }) }),
			obj({ skin: SkinId, shown: int(), lost: arr(str()) }),
		),
		picture: method(obj({ skin: SkinId, ref: str({ max: 80 }) }), union([nul(), obj({ title: str(), data: str() })])),
	},
});

/** The agents' tools, one switch each in Settings. */
export const SKINNER_SWITCHES = ["guide", "read", "save", "offer"] as const;
export const SkinnerToolsKind = skinnerPlugin.thing("tools", toolSwitches(SKINNER_SWITCHES, "Skinner"));

/** What a message about a skin asks for. */
export const Doing = oneOf("find", "make", "change");
export type Doing = Static<typeof Doing>;

/** A skin named in a message: the person reads its name, the agents read all of it and what is wanted. */
export const SkinMention = defineMentionType(skinnerPlugin.id("skin"), obj({ skin: SkinId, doing: opt(Doing) }));
/** A reference picture in a message: the agents see the picture. */
export const PictureMention = defineMentionType(
	skinnerPlugin.id("picture"),
	obj({ skin: SkinId, ref: str({ min: 1, max: 80 }) }),
);
