// The panel's message box: words, pictures dropped, pasted or picked, and what was pointed at.

import { Button, IconButton } from "@earendil-works/elanor-react";
import { CloseSmallIcon, ImageIcon, StopCircleIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { type Picture, readPicture } from "../look.ts";
import { messages } from "../messages.ts";
import styles from "./panel.module.css";

/** How many pictures one message takes. */
const PICTURES_MAX = 8;

export type Held = {
	readonly pictures: readonly Picture[];
	/** Takes files in: pictures here, a recipe to `onRecipe`; answers whether there was one to take. */
	readonly take: (files: Iterable<File>) => void;
	readonly drop: (at: number) => void;
	readonly clear: () => void;
	readonly trouble: string | undefined;
};

/** The pictures waiting to be sent. */
export function usePictures(onOther?: (files: readonly File[]) => void): Held {
	const { t } = useMessages(messages);
	const [pictures, setPictures] = useState<readonly Picture[]>([]);
	const [trouble, setTrouble] = useState<string>();
	const other = useRef(onOther);
	other.current = onOther;
	const take = useCallback(
		(files: Iterable<File>) => {
			const all = [...files];
			const images = all.filter((file) => file.type.startsWith("image/"));
			const rest = all.filter((file) => !file.type.startsWith("image/"));
			setTrouble(undefined);
			if (rest.length > 0) {
				if (other.current === undefined) setTrouble(t("notPicture"));
				else other.current(rest);
			}
			for (const file of images)
				readPicture(file, /^image\.\w+$/.test(file.name) ? "" : file.name).then(
					(picture) => setPictures((before) => [...before, picture].slice(-PICTURES_MAX)),
					() => setTrouble(t("notPicture")),
				);
		},
		[t],
	);
	const drop = useCallback((at: number) => setPictures((before) => before.filter((_, i) => i !== at)), []);
	const clear = useCallback(() => {
		setPictures([]);
		setTrouble(undefined);
	}, []);
	return { pictures, take, drop, clear, trouble };
}

/** Whether a drag carries files. */
const carries = (event: React.DragEvent) => event.dataTransfer.types.includes("Files");

/** Takes files dropped anywhere on what is inside. */
export function DropZone({ take, children }: { readonly take: Held["take"]; readonly children: ReactNode }) {
	const { t } = useMessages(messages);
	const [over, setOver] = useState(false);
	const depth = useRef(0);
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: the picture button is the other way in.
		<div
			className={styles.zone}
			onDragEnter={(event) => {
				if (!carries(event)) return;
				event.preventDefault();
				depth.current++;
				setOver(true);
			}}
			onDragLeave={(event) => {
				if (!carries(event)) return;
				depth.current = Math.max(0, depth.current - 1);
				if (depth.current === 0) setOver(false);
			}}
			onDragOver={(event) => {
				if (!carries(event)) return;
				event.preventDefault();
				event.stopPropagation();
				event.dataTransfer.dropEffect = "copy";
			}}
			onDrop={(event) => {
				if (!carries(event)) return;
				event.preventDefault();
				event.stopPropagation();
				depth.current = 0;
				setOver(false);
				take(event.dataTransfer.files);
			}}
		>
			{children}
			{over ? <div className={styles.dropHere}>{t("dropHere")}</div> : null}
		</div>
	);
}

export function Ask({
	placeholder,
	action,
	label,
	busy = false,
	disabled = false,
	held,
	points = [],
	onUnpoint,
	onStop,
	onSend,
	tall = false,
	accept = "image/*",
}: {
	readonly placeholder: string;
	/** The send button's word. */
	readonly action: string;
	/** What the field is called for those who cannot see it. */
	readonly label: string;
	readonly busy?: boolean;
	readonly disabled?: boolean;
	readonly held: Held;
	readonly points?: readonly { readonly name: string; readonly label: string }[];
	readonly onUnpoint?: (name: string) => void;
	readonly onStop?: (() => void) | undefined;
	/** Sends; answers whether it went, so what did not go stays in the field. */
	readonly onSend: (words: string, pictures: readonly Picture[]) => Promise<boolean>;
	readonly tall?: boolean;
	readonly accept?: string;
}) {
	const { t } = useMessages(messages);
	const [words, setWords] = useState("");
	const [sending, setSending] = useState(false);
	const picker = useRef<HTMLInputElement>(null);
	const empty = words.trim() === "" && held.pictures.length === 0;
	const send = async () => {
		if (empty || sending || disabled) return;
		setSending(true);
		try {
			if (await onSend(words.trim(), held.pictures)) {
				setWords("");
				held.clear();
			}
		} finally {
			setSending(false);
		}
	};
	return (
		<div className={styles.ask} data-skinner-ask="">
			{points.length === 0 && held.pictures.length === 0 ? null : (
				<ul className={styles.with}>
					{points.map(({ name, label: said }) => (
						<li className={styles.chip} key={name}>
							{said}
							<button aria-label={t("leaveOut", said)} onClick={() => onUnpoint?.(name)} type="button">
								<CloseSmallIcon />
							</button>
						</li>
					))}
					{held.pictures.map((picture, at) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: the same picture may be in twice.
						<li className={styles.waiting} key={at}>
							<img alt={picture.title} src={picture.thumb} />
							<button aria-label={t("leaveOut", picture.title || t("picture"))} onClick={() => held.drop(at)} type="button">
								<CloseSmallIcon />
							</button>
						</li>
					))}
				</ul>
			)}
			<textarea
				aria-label={label}
				className={styles.words}
				maxLength={2_000}
				onChange={(event) => setWords(event.currentTarget.value)}
				onKeyDown={(event) => {
					if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
					event.preventDefault();
					void send();
				}}
				onPaste={(event) => {
					const files = [...event.clipboardData.files];
					if (files.length === 0) return;
					event.preventDefault();
					held.take(files);
				}}
				placeholder={placeholder}
				rows={tall ? 3 : 2}
				value={words}
			/>
			<div className={styles.askFoot}>
				<IconButton
					aria-label={t("addPictures")}
					hierarchy="tertiary"
					onClick={() => picker.current?.click()}
					title={t("addPictures")}
				>
					<ImageIcon />
				</IconButton>
				<input
					accept={accept}
					aria-hidden="true"
					className={styles.hidden}
					multiple
					onChange={(event) => {
						held.take(event.currentTarget.files ?? []);
						event.currentTarget.value = "";
					}}
					ref={picker}
					tabIndex={-1}
					type="file"
				/>
				{held.trouble === undefined ? <span className={styles.grow} /> : (
					<span className={`${styles.grow} ${styles.bad}`} role="status">
						{held.trouble}
					</span>
				)}
				{busy && onStop !== undefined ? (
					<Button density="compact" hierarchy="tertiary" iconStart={<StopCircleIcon />} onClick={onStop}>
						{t("stop")}
					</Button>
				) : null}
				<Button
					density="compact"
					disabled={empty || disabled}
					hierarchy="primary"
					onClick={() => void send()}
					pending={sending}
				>
					{action}
				</Button>
			</div>
		</div>
	);
}
