// The references the agents found: keep the ones that feel right, and make a skin from those. A picture comes through
// this Pi (`pictureAt`), so the page never tells a foreign server who is looking.

import { CheckIcon, OpenInNewIcon, useAction, useHost, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import { type Found, SkinBook, type SkinId } from "../contract.ts";
import { messages } from "../messages.ts";
import styles from "./panel.module.css";

/** Pictures fetched on this page, by their address, so going back to the board shows them at once. */
const fetched = new Map<string, Promise<{ readonly blob: Blob; readonly url: string }>>();
const FETCHED_MAX = 120;

/** The picture at `image` of `skin`'s board, once. */
export function useFetch(skin: SkinId): (image: string) => Promise<{ readonly blob: Blob; readonly url: string }> {
	const host = useHost();
	const action = useAction();
	return (image) => {
		const known = fetched.get(image);
		if (known !== undefined) return known;
		const next = (async () => {
			const answer = await action.overlap(async (ctx) => {
				const book = await host.get(SkinBook, { skin }, ctx);
				try {
					return (await book.pictureAt({ image }, ctx)).url;
				} finally {
					book.release();
				}
			});
			if (answer.kind === "failed") throw new Error(answer.error);
			const response = await fetch(answer.value);
			if (!response.ok) throw new Error(String(response.status));
			const blob = await response.blob();
			return { blob, url: URL.createObjectURL(blob) };
		})();
		fetched.set(image, next);
		next.catch(() => fetched.delete(image));
		if (fetched.size > FETCHED_MAX) {
			const [oldest, picture] = fetched.entries().next().value ?? [];
			if (oldest !== undefined && picture !== undefined) {
				fetched.delete(oldest);
				picture.then(({ url }) => URL.revokeObjectURL(url), () => undefined);
			}
		}
		return next;
	};
}

function Picture({ skin, image, title }: { readonly skin: SkinId; readonly image: string; readonly title: string }) {
	const get = useFetch(skin);
	const [url, setUrl] = useState<string | null>();
	// biome-ignore lint/correctness/useExhaustiveDependencies: `get` is new at each render and means the same.
	useEffect(() => {
		let shown = true;
		get(image).then(
			(picture) => shown && setUrl(picture.url),
			() => shown && setUrl(null),
		);
		return () => {
			shown = false;
		};
	}, [image]);
	if (url === undefined) return <span className={styles.noPicture} data-waiting="" />;
	if (url === null) return <span className={styles.noPicture}>{title}</span>;
	return <img alt="" decoding="async" src={url} />;
}

export function Board({
	skin,
	found,
	onKeep,
}: {
	readonly skin: SkinId;
	readonly found: readonly Found[];
	readonly onKeep: (image: string, kept: boolean) => void;
}) {
	const { t } = useMessages(messages);
	return (
		<section className={styles.board} data-skinner-board="">
			<p className={styles.lead}>{t("boardLead")}</p>
			<ul className={styles.found}>
				{found.map((one) => (
					<li data-kept={one.kept ? "" : undefined} key={one.image}>
						<button
							aria-label={one.title}
							aria-pressed={one.kept}
							className={styles.pickFound}
							onClick={() => onKeep(one.image, !one.kept)}
							type="button"
						>
							<Picture image={one.image} skin={skin} title={one.title} />
							{one.kept ? (
								<span className={styles.keptMark}>
									<CheckIcon />
								</span>
							) : null}
						</button>
						<a href={one.url} rel="noreferrer" target="_blank">
							<span>{one.title}</span>
							<OpenInNewIcon />
						</a>
						{one.why === "" ? null : <p>{one.why}</p>}
					</li>
				))}
			</ul>
		</section>
	);
}
