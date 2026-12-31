// The panel's own controls, one line each. They are the browser's own (a list, a slider, a colour well), so they keep
// working under any skin, also one that went wrong.

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { JsonValue } from "@earendil-works/pi-roam/v1";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { palette } from "../engine/modes.ts";
import { type Mode, RANGES, type Recipe } from "../engine/recipe.js";
import { messages } from "../messages.ts";
import styles from "./panel.module.css";

/** What a control writes with: `hold` shows a change while it is dragged, `put` keeps it as a version. */
export type Edit = {
	readonly recipe: Recipe;
	readonly hold: (patch: JsonValue) => void;
	readonly put: (patch: JsonValue, note: string) => void;
};

/** The field at `path` (`shape.radius`) of a recipe. */
export function at(recipe: Recipe, path: string): unknown {
	return path.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], recipe);
}

/** A patch that sets the field at `path`. */
export function nest(path: string, value: JsonValue): JsonValue {
	return path.split(".").reduceRight<JsonValue>((inner, key) => ({ [key]: inner }), value);
}

export function Row({ label, children }: { readonly label: string; readonly children: ReactNode }) {
	return (
		// biome-ignore lint/a11y/noLabelWithoutControl: the control is the child.
		<label className={styles.row}>
			<span className={styles.rowName}>{label}</span>
			{children}
		</label>
	);
}

export function Pick({
	label,
	path,
	options,
	edit,
}: {
	readonly label: string;
	readonly path: string;
	readonly options: readonly (readonly [value: string, label: string])[];
	readonly edit: Edit;
}) {
	return (
		<Row label={label}>
			<select
				className={styles.select}
				data-skinner-field={path}
				onChange={(event) => edit.put(nest(path, event.currentTarget.value), label)}
				value={String(at(edit.recipe, path))}
			>
				{options.map(([value, name]) => (
					<option key={value} value={value}>
						{name}
					</option>
				))}
			</select>
		</Row>
	);
}

/** Whether the skin has a light and a dark half, or one of them alone. */
export function Modes({ edit }: { readonly edit: Edit }) {
	const { t } = useMessages(messages);
	return (
		<Row label={t("modes")}>
			<select
				className={styles.select}
				data-skinner-field="colors.only"
				onChange={(event) => {
					const { value } = event.currentTarget;
					edit.put({ colors: { only: value === "" ? null : value } }, t("modes"));
				}}
				value={edit.recipe.colors.only ?? ""}
			>
				<option value="">{t("modesBoth")}</option>
				<option value="light">{t("modesLight")}</option>
				<option value="dark">{t("modesDark")}</option>
			</select>
		</Row>
	);
}

export function Check({ label, path, edit }: { readonly label: string; readonly path: string; readonly edit: Edit }) {
	return (
		<Row label={label}>
			<input
				checked={at(edit.recipe, path) === true}
				className={styles.check}
				data-skinner-field={path}
				onChange={(event) => edit.put(nest(path, event.currentTarget.checked), label)}
				type="checkbox"
			/>
		</Row>
	);
}

export function Slide({
	label,
	path,
	step = 1,
	show = String,
	edit,
}: {
	readonly label: string;
	readonly path: string;
	readonly step?: number;
	readonly show?: (value: number) => string;
	readonly edit: Edit;
}) {
	const [least, most] = RANGES[path] ?? [0, 1, 0];
	const value = Number(at(edit.recipe, path));
	const moved = useRef(false);
	const keep = (input: HTMLInputElement) => {
		if (!moved.current) return;
		moved.current = false;
		edit.put(nest(path, Number(input.value)), label);
	};
	return (
		<Row label={label}>
			<input
				className={styles.slide}
				data-skinner-field={path}
				max={most}
				min={least}
				onBlur={(event) => keep(event.currentTarget)}
				onChange={(event) => {
					moved.current = true;
					edit.hold(nest(path, Number(event.currentTarget.value)));
				}}
				onKeyUp={(event) => keep(event.currentTarget)}
				onPointerUp={(event) => keep(event.currentTarget)}
				step={step}
				style={{ "--at": `${((value - least) / (most - least || 1)) * 100}%` } as React.CSSProperties}
				type="range"
				value={value}
			/>
			<output className={styles.number}>{show(value)}</output>
		</Row>
	);
}

/** The machine's own fonts, as a recipe calls them and as a person reads them. */
const SYSTEM: Readonly<Record<string, string>> = {
	system: "System",
	"system-serif": "System serif",
	"system-mono": "System mono",
	"system-rounded": "System rounded",
};
export const fontName = (font: string): string => SYSTEM[font] ?? font;
const fontCalled = (name: string): string =>
	Object.keys(SYSTEM).find((font) => SYSTEM[font]?.toLowerCase() === name.toLowerCase()) ?? name;

/** Fonts worth a try, for the list under a font's field; any other name of the library works too. */
const FONTS =
	"system,system-serif,system-mono,system-rounded,Albert Sans,Archivo,Archivo Narrow,Atkinson Hyperlegible,Barlow Condensed,Bodoni Moda,Chivo Mono,Cormorant Garamond,Courier Prime,DM Mono,DM Sans,EB Garamond,Fira Code,Fragment Mono,Fraunces,Geist,Geist Mono,Gloock,Hanken Grotesk,IBM Plex Mono,IBM Plex Sans,IBM Plex Serif,Inconsolata,Instrument Sans,Instrument Serif,Inter,JetBrains Mono,Jost,Karla,Libre Baskerville,Libre Caslon Text,Libre Franklin,Literata,Manrope,Newsreader,Old Standard TT,Oswald,Outfit,Overpass,Playfair Display,Public Sans,Red Hat Mono,Rubik,Saira Condensed,Schibsted Grotesk,Share Tech Mono,Source Code Pro,Source Serif 4,Space Grotesk,Space Mono,Spectral,Syne,Unbounded,VT323,Work Sans,Young Serif".split(
		",",
	);

export function Font({
	label,
	path,
	empty,
	edit,
}: {
	readonly label: string;
	readonly path: string;
	/** What stands there while the recipe names none; with it, the font can be taken out again. */
	readonly empty?: string;
	readonly edit: Edit;
}) {
	const { t } = useMessages(messages);
	const list = useId();
	const value = (at(edit.recipe, path) as string | undefined) ?? "";
	/** What is in the field while it has the focus: nothing at first, so the list offers every font. */
	const [text, setText] = useState<string>();
	const dropped = useRef(false);
	const keep = (next: string) => {
		const name = fontCalled(next.trim());
		if (name !== "" && name !== value) edit.put(nest(path, name), label);
	};
	const input = (
		<input
				className={styles.text}
				data-skinner-field={path}
				list={list}
				aria-label={label}
				maxLength={40}
				onBlur={() => {
					if (text !== undefined && !dropped.current) keep(text);
					dropped.current = false;
					setText(undefined);
				}}
				onChange={(event) => {
					const next = event.currentTarget.value;
					setText(next);
					// Picked from the list, not typed to its end: a list's pick changes more than one letter
					if (FONTS.includes(fontCalled(next)) && Math.abs(next.length - (text ?? "").length) > 1) keep(next);
				}}
				onFocus={() => setText("")}
				onKeyDown={(event) => {
					if (event.key === "Enter") event.currentTarget.blur();
					if (event.key === "Escape") {
						event.stopPropagation();
						dropped.current = true;
						event.currentTarget.blur();
					}
				}}
				placeholder={fontName(value) || empty}
				spellCheck={false}
				type="text"
				value={text ?? fontName(value)}
			/>
	);
	return (
		<div className={styles.row}>
			<span className={styles.rowName}>{label}</span>
			{input}
			{empty === undefined || value === "" ? null : (
				<button
					aria-label={t("backToAuto", label)}
					className={styles.reset}
					onClick={() => edit.put(nest(path, null), t("backToAuto", label))}
					title={empty}
					type="button"
				>
					×
				</button>
			)}
			<datalist id={list}>
				{FONTS.map((font) => (
					<option key={font} value={fontName(font)} />
				))}
			</datalist>
		</div>
	);
}

/** One colour of one mode. What the recipe does not give is worked out, and says so. */
export function Color({
	label,
	name,
	mode,
	big = false,
	edit,
}: {
	readonly label: string;
	readonly name: string;
	readonly mode: Mode;
	readonly big?: boolean;
	readonly edit: Edit;
}) {
	const { t } = useMessages(messages);
	const path = `colors.${mode}.${name}`;
	const given = at(edit.recipe, path) as string | undefined;
	const value = (palette(edit.recipe, mode) as unknown as Record<string, string>)[name] ?? "#000000";
	const well = useRef<HTMLInputElement>(null);
	const latest = useRef(edit);
	latest.current = edit;
	const own = useRef(given);
	own.current = given;
	// React's `onChange` fires while a colour is dragged; the browser's own `change` says when it was chosen
	useEffect(() => {
		const input = well.current;
		if (input === null) return;
		const chosen = () => latest.current.put(nest(path, input.value), label);
		input.addEventListener("change", chosen);
		return () => input.removeEventListener("change", chosen);
	}, [path, label]);
	const input = (
		<input
			aria-label={label}
			className={styles.well}
			data-skinner-field={path}
			onChange={(event) => edit.hold(nest(path, event.currentTarget.value))}
			ref={well}
			type="color"
			value={value}
		/>
	);
	if (big)
		return (
			// biome-ignore lint/a11y/noLabelWithoutControl: the control is inside.
			<label className={styles.bigColor}>
				{input}
				<span>{label}</span>
				<code>{value}</code>
			</label>
		);
	return (
		<div className={styles.row}>
			{/* biome-ignore lint/a11y/noLabelWithoutControl: the control is inside. */}
			<label className={styles.colorRow}>
				<span className={styles.rowName}>{label}</span>
				{given === undefined ? <span className={styles.auto}>{t("auto")}</span> : <code>{value}</code>}
				{input}
			</label>
			{given === undefined ? null : (
				<button
					aria-label={t("backToAuto", label)}
					className={styles.reset}
					onClick={() => edit.put(nest(path, null), t("backToAuto", label))}
					title={t("auto")}
					type="button"
				>
					×
				</button>
			)}
		</div>
	);
}
