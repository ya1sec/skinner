// Bringing pictures and links into a skin, and starting one from them.

import { type Context, uuidv7 } from "@earendil-works/pi-roam/v1";
import type { Reference } from "@earendil-works/pi-roam/v1";
import type { NewRef, SkinBook } from "../contract.ts";
import { firstDraft, measure, type Picture } from "../look.ts";

type Book = Reference<typeof SkinBook>;

/** The addresses in `words` as references, and the words without them. */
export function linksIn(words: string): { readonly rest: string; readonly links: readonly NewRef[] } {
	const links: NewRef[] = [];
	const rest = words.replace(/https:\/\/[^\s<>"')\]]+/g, (written) => {
		const url = written.replace(/[.,;:!?]+$/, "");
		let title: string;
		try {
			const { hostname, pathname } = new URL(url);
			title = `${hostname.replace(/^www\./, "")}${pathname === "/" ? "" : pathname}`.slice(0, 120);
		} catch {
			return written;
		}
		if (!links.some((one) => one.url === url)) links.push({ ref: uuidv7(), kind: "link", title, url });
		return "";
	});
	return { rest: rest.replace(/[ \t]{2,}/g, " ").trim(), links: links.slice(0, 8) };
}

/** A picture as a reference to save. */
export function asRef(picture: Picture, of: Pick<NewRef, "url" | "why"> = {}): NewRef {
	return {
		ref: uuidv7(),
		kind: of.url === undefined ? "picture" : "link",
		title: picture.title,
		thumb: picture.thumb,
		picture: picture.data,
		...(of.url === undefined ? {} : { url: of.url }),
		...(of.why === undefined || of.why === "" ? {} : { why: of.why }),
	};
}

/**
 * Saves `refs` with the skin and what was measured in `pictures`; with no version yet, a first draft from the colours
 * alone, so there is something to see before the agents have answered.
 */
export async function bringIn(
	book: Book,
	{
		refs,
		pictures,
		draft,
	}: {
		readonly refs: readonly NewRef[];
		readonly pictures: readonly Picture[];
		/** The first draft's name and note; none where the skin has a version. */
		readonly draft: { readonly name: string; readonly note: string } | undefined;
	},
	ctx: Context,
): Promise<void> {
	// One at a time: each carries a large picture
	for (const ref of refs) await book.addRefs({ refs: [ref] }, ctx);
	if (pictures.length === 0) return;
	const measured = measure(pictures);
	await book.setMeasured({ measured }, ctx);
	const recipe = draft === undefined ? undefined : firstDraft(measured, draft.name);
	if (recipe !== undefined && draft !== undefined) await book.change({ patch: recipe, note: draft.note }, ctx);
}
