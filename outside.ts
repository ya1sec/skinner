// The only things Skinner asks the outside for: a font by its name, and a picture an agent offered as a reference.
// Both are fetched by the server, kept on this machine, and never from an address inside the person's own network.

import { createHash } from "node:crypto";
import { lookup } from "node:dns";
import { mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import { get } from "node:https";
import { BlockList, isIP } from "node:net";
import { join } from "node:path";
import type { Face } from "./contract.ts";

const PRIVATE = new BlockList();
for (const [net, bits] of [
	["0.0.0.0", 8],
	["10.0.0.0", 8],
	["100.64.0.0", 10],
	["127.0.0.0", 8],
	["169.254.0.0", 16],
	["172.16.0.0", 12],
	["192.0.0.0", 24],
	["192.0.2.0", 24],
	["192.88.99.0", 24],
	["192.168.0.0", 16],
	["198.18.0.0", 15],
	["198.51.100.0", 24],
	["203.0.113.0", 24],
	["224.0.0.0", 3],
] as const)
	PRIVATE.addSubnet(net, bits, "ipv4");
const PUBLIC6 = new BlockList();
PUBLIC6.addSubnet("2000::", 3, "ipv6");
for (const [net, bits] of [
	["2001::", 23],
	["2001:db8::", 32],
	["2002::", 16],
	["3fff::", 20],
] as const)
	PRIVATE.addSubnet(net, bits, "ipv6");

/** Whether an address is out on the internet, and not this machine, its network, or a way around to either. */
export function isPublic(address: string): boolean {
	if (isIP(address) === 4) return !PRIVATE.check(address, "ipv4");
	return isIP(address) === 6 && PUBLIC6.check(address, "ipv6") && !PRIVATE.check(address, "ipv6");
}

export type Got = { readonly type: string; readonly bytes: Buffer };

const HOPS = 4;

/** What an https address answers, up to `max` bytes. The name is looked up once, and only a public answer is used. */
export async function fetchOutside(address: string, max: number, signal: AbortSignal, hops = HOPS): Promise<Got> {
	const url = new URL(address);
	if (url.protocol !== "https:" || (url.port !== "" && url.port !== "443")) throw new Error("not an https address");
	if (url.username !== "" || url.password !== "") throw new Error("an address with a sign-in in it");
	if (isIP(url.hostname.replace(/^\[|\]$/g, "")) !== 0) throw new Error("not a public name");
	const answer = await new Promise<Got | string>((resolve, reject) => {
		const request = get(
			url,
			{
				signal,
				headers: { accept: "*/*", "user-agent": "Mozilla/5.0 (compatible; Skinner)" },
				lookup: (host, _options, done) =>
					lookup(host, { all: true }, (error, found) => {
						if (error) return done(error, []);
						const fine = found.filter((one) => isPublic(one.address));
						if (fine.length === 0) return done(new Error("not a public address"), []);
						done(null, fine);
					}),
			},
			(response) => {
				const status = response.statusCode ?? 0;
				const to = response.headers.location;
				if (status >= 300 && status < 400 && to !== undefined) {
					response.resume();
					return resolve(new URL(to, url).href);
				}
				if (status !== 200) {
					response.resume();
					return reject(new Error(`it answered ${status}`));
				}
				const parts: Buffer[] = [];
				let size = 0;
				response.on("data", (part: Buffer) => {
					size += part.length;
					if (size > max) request.destroy(new Error("too large"));
					else parts.push(part);
				});
				response.on("end", () =>
					resolve({ type: (response.headers["content-type"] ?? "").split(";")[0]!.trim(), bytes: Buffer.concat(parts) }),
				);
				response.on("error", reject);
			},
		);
		request.on("error", reject);
	});
	if (typeof answer !== "string") return answer;
	if (hops <= 1) throw new Error("too many redirects");
	return fetchOutside(answer, max, signal, hops - 1);
}

/** A picture's type by its first bytes, whatever its server called it; none for anything a browser could run. */
export function pictureType(bytes: Buffer): string | undefined {
	const starts = (text: string, at = 0) => bytes.subarray(at, at + text.length).toString("latin1") === text;
	if (starts("\x89PNG")) return "image/png";
	if (starts("\xff\xd8\xff")) return "image/jpeg";
	if (starts("GIF8")) return "image/gif";
	if (starts("RIFF") && starts("WEBP", 8)) return "image/webp";
	if (starts("ftypavif", 4)) return "image/avif";
	return undefined;
}

const PICTURE_BYTES = 12_000_000;
const FONT_BYTES = 1_500_000;
const PATIENCE_MS = 15_000;
/** How many files are kept; the ones unused the longest go first. */
const KEPT = 240;

const keyOf = (address: string) => createHash("sha256").update(address).digest("hex");

/** `address`'s bytes, from the folder when they are there. What does not pass `fine` is never kept. */
async function kept(
	folder: string,
	address: string,
	max: number,
	fine: (bytes: Buffer) => boolean,
	signal: AbortSignal,
): Promise<Buffer> {
	const file = join(folder, keyOf(address));
	try {
		const bytes = await readFile(file);
		const now = new Date();
		void utimes(file, now, now).catch(() => {});
		return bytes;
	} catch {
		// Not here yet.
	}
	const { bytes } = await fetchOutside(address, max, AbortSignal.any([signal, AbortSignal.timeout(PATIENCE_MS)]));
	if (!fine(bytes)) throw new Error("it is not what was asked for");
	await mkdir(folder, { recursive: true, mode: 0o700 });
	const next = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`;
	await writeFile(next, bytes, { mode: 0o600 });
	await rename(next, file);
	await trim(folder);
	return bytes;
}

async function trim(folder: string): Promise<void> {
	const names = await readdir(folder);
	if (names.length <= KEPT) return;
	const all = await Promise.all(
		names.map(async (name) => ({ name, at: (await stat(join(folder, name)).catch(() => undefined))?.mtimeMs ?? 0 })),
	);
	all.sort((a, b) => a.at - b.at);
	await Promise.all(all.slice(0, names.length - KEPT).map(({ name }) => rm(join(folder, name), { force: true })));
}

/** A reference picture. */
export async function picture(folder: string, address: string, signal: AbortSignal): Promise<Got> {
	const bytes = await kept(folder, address, PICTURE_BYTES, (got) => pictureType(got) !== undefined, signal);
	return { type: pictureType(bytes)!, bytes };
}

const FONTS = "https://fonts.bunny.net";
const WEIGHTS = "300,400,500,600,700,800";
/** The alphabets that are brought: more would make a page's first frame wait for letters nobody typed. */
const ALPHABETS = new Set(["latin", "latin-ext"]);

/** The files of font `family`, or none when the library has no such font. */
export async function font(folder: string, family: string, signal: AbortSignal): Promise<Face[]> {
	const slug = family.toLowerCase().replace(/ +/g, "-");
	const sheet = `${FONTS}/css?family=${encodeURIComponent(slug)}:${WEIGHTS}`;
	// For a name it does not have, the library answers well and with an empty sheet: `kept` throws then, and so does this
	const css = (await kept(folder, sheet, 200_000, (got) => got.includes("@font-face"), signal)).toString("utf8");
	const wanted = facesIn(css, slug);
	if (wanted.length === 0) throw new Error(`no files for ${family}`);
	return Promise.all(
		wanted.map(async ({ url, ...face }) => ({
			...face,
			data: (await kept(folder, url, FONT_BYTES, (got) => got.subarray(0, 4).toString() === "wOF2", signal)).toString(
				"base64",
			),
		})),
	);
}

/** The files a font's stylesheet names, one per weight and alphabet, only from the library's own folder of that font. */
export function facesIn(css: string, slug: string): (Omit<Face, "data"> & { readonly url: string })[] {
	const out: (Omit<Face, "data"> & { readonly url: string })[] = [];
	for (const [, alphabet, body] of css.matchAll(/\/\*\s*([a-z-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)) {
		if (alphabet === undefined || body === undefined || !ALPHABETS.has(alphabet)) continue;
		const url = /url\((https:\/\/fonts\.bunny\.net\/[a-z0-9-]+\/files\/[a-z0-9.-]+\.woff2)\)/.exec(body)?.[1];
		const weight = /font-weight:\s*(\d{3}(?:\s+\d{3})?)\s*;/.exec(body)?.[1];
		const range = /unicode-range:\s*([U+0-9A-Fa-f?,\s-]+);/.exec(body)?.[1];
		if (url === undefined || weight === undefined || !url.startsWith(`${FONTS}/${slug}/`)) continue;
		out.push({ weight, style: "normal", range: range?.trim() ?? "", url });
	}
	return out;
}
