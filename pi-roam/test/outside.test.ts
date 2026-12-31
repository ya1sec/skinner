// What Skinner fetches, checked without fetching: which addresses are outside, what counts as a picture, and which
// files of a font's stylesheet are taken.
import assert from "node:assert/strict";
import { test } from "node:test";
import { merge } from "../merge.ts";
import { facesIn, fetchOutside, isPublic, pictureType } from "../outside.ts";

test("only addresses out on the internet are outside", () => {
	for (const address of ["1.1.1.1", "8.8.8.8", "2606:4700:4700::1111"]) assert.ok(isPublic(address), address);
	for (const address of ["127.0.0.1", "10.1.2.3", "192.168.1.1", "172.20.0.1", "169.254.169.254", "100.100.1.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "::1", "::", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "64:ff9b::7f00:1", "2002:7f00:1::", "2001:db8::1", "localhost", ""])
		assert.ok(!isPublic(address), address);
});

test("an address that could reach this machine is refused before anything is sent", async () => {
	for (const address of ["http://example.com/", "https://127.0.0.1/", "https://2130706433/", "https://[::1]/", "https://example.com:8931/", "https://me:secret@example.com/", "file:///etc/hosts", "https://localhost/"])
		await assert.rejects(fetchOutside(address, 1_000, AbortSignal.timeout(3_000)), Error, address);
});

test("a picture is one by its first bytes, and a drawing with scripts in it is none", () => {
	assert.equal(pictureType(Buffer.from("\x89PNG\r\n", "latin1")), "image/png");
	assert.equal(pictureType(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
	for (const text of ["<svg onload=alert(1)>", "<!doctype html>", "RIFF0000WAVE", ""]) assert.equal(pictureType(Buffer.from(text)), undefined);
});

test("a font's files are taken from its own folder only", () => {
	const face = (url: string) => `/* latin */\n@font-face { font-family: 'Lora'; font-weight: 400; src: url(${url}) format('woff2'); unicode-range: U+0000-00FF; }\n`;
	assert.equal(facesIn(face("https://fonts.bunny.net/lora/files/lora-latin-400-normal.woff2"), "lora").length, 1);
	for (const url of ["https://fonts.bunny.net/other/files/a.woff2", "https://example.com/lora/files/a.woff2", "http://fonts.bunny.net/lora/files/a.woff2", "https://fonts.bunny.net/lora/files/../../x.woff2"])
		assert.equal(facesIn(face(url), "lora").length, 0, url);
});

test("a change goes into the parts it names, takes away with null, and cannot reach a prototype", () => {
	assert.deepEqual(merge({ a: { b: 1, c: 2 }, d: 3 }, { a: { b: null, e: 4 } }), { a: { c: 2, e: 4 }, d: 3 });
	merge({}, JSON.parse('{"__proto__":{"bad":1},"constructor":{"prototype":{"bad":1}}}'));
	assert.equal(({} as { bad?: number }).bad, undefined);
});
