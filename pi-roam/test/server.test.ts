// The server's half on a real server: whose a skin is, what the agents of a session may do with it, and that nobody
// else gets near it. One server for all of it; nothing here asks the network for anything.
import assert from "node:assert/strict";
import { after, before, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, type Ctx, type PiRoamPrincipal, sessionOf } from "@earendil-works/pi-roam/v1";
import {
	owner,
	person,
	refused,
	TEST_MODEL_PROVIDER,
	type TestHarness,
	type TestServer,
	testHarness,
	testServer,
} from "@earendil-works/pi-roam/v1/testing";
import { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-roam/v1/worker";
import { MySkins, SkinBook, type SkinId } from "../contract.ts";
import { NOBODY, SkinnerStore } from "../store.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const COLORS = { light: { ground: "#ffffff", ink: "#111111", accent: "#0a58ca" }, dark: { ground: "#111111", ink: "#f2f2f2", accent: "#7ab0ff" } };
const RECIPE = { name: "Harbor", colors: COLORS };

let t: TestServer;
let h: TestHarness;
let me: PiRoamPrincipal;
let other: PiRoamPrincipal;

before(async () => {
	t = await testServer({ plugins: [ROOT, TEST_MODEL_PROVIDER] }, context);
	h = await testHarness(t, { plugins: [ROOT] }, context);
	me = await owner(t, context);
	other = await person(t, { name: "Ann" }, context);
});
after(async () => {
	try {
		await h?.close(context);
	} finally {
		await t?.close(context);
	}
});

const as = <T>(principal: PiRoamPrincipal, fn: (ctx: Ctx<PiRoamPrincipal>) => Promise<T>): Promise<T> =>
	t.host.root(fn, context, { principal });
const inside = <T>(fn: (store: Awaited<ReturnType<typeof storeOf>>, ctx: Ctx<PiRoamPrincipal>) => Promise<T>) =>
	t.host.root(async (ctx) => fn(await storeOf(ctx), ctx), context);
const storeOf = (ctx: Ctx<PiRoamPrincipal>) => ctx.get(SkinnerStore, {});
const make = (principal: PiRoamPrincipal, beside = false) =>
	as(principal, async (ctx) => {
		const mine = await ctx.get(MySkins, {});
		return (await mine.make({ recipe: RECIPE, note: "", ...(beside ? { session: sessionOf(h.workspace) } : {}) }, ctx)).skin;
	});
const read = (skin: SkinId) => inside((store, ctx) => store.read({ skin }, ctx));

/** What the session's agent hears back from a script of `code`. */
async function script(code: string): Promise<string> {
	h.respond([
		fauxAssistantMessage([fauxToolCall("codemode", { code })], { stopReason: "toolUse" }),
		fauxAssistantMessage([fauxText("Done.")]),
	]);
	assert.equal((await h.ask("Go on.", context)).status, "done");
	return h.results().at(-1)!.text;
}
const tool = (name: string, args: object) => `return await tools.ya1sec__skinner__tools__${name}(${JSON.stringify(args)})`;

it("keeps a person's skins to them alone", async () => {
	const skin = await make(me);
	await as(other, async (ctx) => {
		const theirs = await ctx.get(MySkins, {});
		await refused(theirs.copy({ skin, name: "Mine now" }, ctx), "invalid", "gone");
		await refused(theirs.remove({ skin }, ctx), "invalid", "gone");
		await refused((async () => (await ctx.get(SkinBook, { skin })).change({ patch: { name: "Mine now" }, note: "" }, ctx))());
	});
	assert.equal(((await read(skin)).recipe as { name: string }).name, "Harbor");
});

it("lets nobody bring a skin beside a session they are not in", async () => {
	const session = sessionOf(h.workspace);
	await as(other, async (ctx) => {
		const mine = await ctx.get(MySkins, {});
		await refused(mine.make({ recipe: RECIPE, session }, ctx));
		const { skin } = await mine.make({ recipe: RECIPE }, ctx);
		await refused((await ctx.get(SkinBook, { skin })).open({ session }, ctx));
		await refused(mine.take({ skin, session }, ctx));
	});
});

it("keeps versions, goes back, and leaves the later ones behind at the next change", async () => {
	const skin = await make(me);
	await as(me, async (ctx) => {
		const book = await ctx.get(SkinBook, { skin });
		assert.equal((await book.change({ patch: { shape: { radius: 20 } }, note: "Rounder" }, ctx)).version, 2);
		assert.equal((await book.change({ patch: { shape: { radius: 20 } }, note: "Again" }, ctx)).same, true);
		assert.equal((await book.change({ patch: { shape: { radius: 4 } }, note: "Less" }, ctx)).version, 3);
		await book.go({ to: 1 }, ctx);
		assert.equal((await read(skin)).at, 1);
		assert.equal((await book.change({ patch: { colors: { light: { panel: "#ddeeff" } } }, note: "" }, ctx)).version, 2);
		await book.go({ to: 3 }, ctx);
		assert.equal((await read(skin)).at, 2, "the third version went when another second one was made");
		await book.change({ patch: { colors: { light: { panel: null } } }, note: "" }, ctx);
		const { recipe } = await read(skin);
		assert.equal((recipe as { colors: { light: { panel?: string } } }).colors.light.panel, undefined);
		await refused(book.change({ patch: { colors: null }, note: "" }, ctx), "invalid", "notRecipe");
	});
});

it("keeps what a person kept when the agents offer it again", async () => {
	const skin = await make(me);
	const one = (n: number) => ({ title: `${n}`, url: "https://example.com/", image: `https://example.com/${n}.png`, why: "", kept: false });
	const found = await inside(async (store, ctx) => {
		await store.offer({ skin, found: [one(1), one(2)] }, ctx);
		await store.keep({ skin, image: one(2).image, kept: true }, ctx);
		await store.offer({ skin, found: [one(2), one(3)] }, ctx);
		return (await store.read({ skin }, ctx)).found;
	});
	assert.deepEqual(found.map(({ title, kept }) => `${title} ${kept}`), ["2 true", "3 false"]);
});

it("lets a session's agents make a skin, which is nobody's until a person of the session takes it", async () => {
	const said = await script(tool("save", { recipe: { ...RECIPE, name: "Quay" }, note: "Made" }));
	const skin = /"skin":\s*"([0-9a-f-]+)"/.exec(said)?.[1] as SkinId;
	assert.ok(skin, said);
	assert.equal((await read(skin)).person, NOBODY);
	await as(other, async (ctx) => refused((await ctx.get(MySkins, {})).take({ skin, session: sessionOf(h.workspace) }, ctx)));
	await as(me, async (ctx) => (await ctx.get(MySkins, {})).take({ skin, session: sessionOf(h.workspace) }, ctx));
	assert.equal((await read(skin)).person, me.kind === "person" ? me.person : undefined);
});

it("shows a session's agents the skin open beside it, and no other", async () => {
	const elsewhere = await make(me);
	const open = await make(me, true);
	assert.match(await script(tool("read", {})), new RegExp(open));
	await script(tool("save", { recipe: { shape: { radius: 2 } }, note: "Sharper" }));
	assert.equal((await read(open)).note, "Sharper");
	assert.match(await script(tool("read", { skin: elsewhere })), /not open beside this session/);
	assert.match(await script(tool("save", { skin: elsewhere, recipe: { name: "Taken" }, note: "Taken" })), /not open beside this session/);
	assert.equal((await read(elsewhere)).at, 1);
});

it("does not load an offered picture from this machine or its network", async () => {
	const skin = await make(me, true);
	const at = (image: string) => ({ title: image, url: "https://example.com/", image, why: "" });
	const said = await script(tool("offer", { references: [at("https://127.0.0.1/a.png"), at("https://[::1]/a.png"), at("https://localhost/a.png"), at("https://example.com:8931/a.png")] }));
	assert.match(said, /"shown":\s*0/);
	assert.deepEqual((await read(skin)).found, []);
});

it("lets go of a session's skins with the session, and of a person's with the person", async () => {
	const kept = await make(me, true);
	const left = await inside((store, ctx) => store.make({ person: NOBODY, session: sessionOf(h.workspace), words: "", recipe: RECIPE, note: "", by: "agent" }, ctx));
	const ann = await make(other);
	await inside(async (store, ctx) => {
		await store.forgetSession({ session: sessionOf(h.workspace) }, ctx);
		await store.forgetPersons({ persons: other.kind === "person" ? [other.person] : [] }, ctx);
	});
	assert.equal((await read(kept)).recipe !== null, true);
	await refused(read(left.skin), "invalid", "gone");
	await refused(read(ann), "invalid", "gone");
	assert.deepEqual(t.errors, []);
});
