// Changing a skin by hand: every field of the recipe, in the four groups Skinner for Hermes has.

import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useEffect, useRef } from "react";
import { CHOICES, type Mode } from "../engine/recipe.js";
import { messages } from "../messages.ts";
import { Check, Color, type Edit, Font, Modes, Pick, Slide } from "./fields.tsx";
import styles from "./panel.module.css";

export const GROUPS = ["color", "type", "shape", "chat"] as const;
export type Group = (typeof GROUPS)[number];

const percent = (value: number) => `${Math.round(value * 100)}%`;
const pixels = (value: number) => `${value} px`;

function Fold({
	title,
	open,
	onOpen,
	children,
	name,
}: {
	readonly title: string;
	readonly name: Group;
	readonly open: boolean;
	readonly onOpen: (open: boolean) => void;
	readonly children: ReactNode;
}) {
	const fold = useRef<HTMLDetailsElement>(null);
	const was = useRef(open);
	useEffect(() => {
		// Opened from elsewhere (something was pointed at): bring it into sight
		if (open && !was.current) fold.current?.scrollIntoView({ block: "nearest" });
		was.current = open;
	}, [open]);
	return (
		<details
			className={styles.fold}
			data-skinner-group={name}
			onToggle={(event) => {
				if (event.currentTarget.open !== open) {
					was.current = event.currentTarget.open;
					onOpen(event.currentTarget.open);
				}
			}}
			open={open}
			ref={fold}
		>
			<summary>{title}</summary>
			<div className={styles.rows}>{children}</div>
		</details>
	);
}

export function Controls({
	edit,
	mode,
	open,
	onOpen,
}: {
	readonly edit: Edit;
	readonly mode: Mode;
	readonly open: ReadonlySet<Group>;
	readonly onOpen: (group: Group, open: boolean) => void;
}) {
	const { t } = useMessages(messages);
	const fold = (name: Group, title: string, children: ReactNode) => (
		<Fold name={name} onOpen={(next) => onOpen(name, next)} open={open.has(name)} title={title}>
			{children}
		</Fold>
	);
	const pick = (label: string, path: string) => (
		<Pick
			edit={edit}
			label={label}
			options={(CHOICES[path] ?? []).map((value) => [value, t("word", value)] as const)}
			path={path}
		/>
	);
	const slide = (label: string, path: string, step?: number, show: (value: number) => string = pixels) => (
		<Slide edit={edit} label={label} path={path} show={show} {...(step === undefined ? {} : { step })} />
	);
	return (
		<div className={styles.folds}>
			{fold(
				"color",
				t(mode === "light" ? "groupColorLight" : "groupColorDark"),
				<>
					<Modes edit={edit} />
					{(
						[
							["panel", "colorSidebar"],
							["lift", "colorMenus"],
							["mine", "colorMine"],
							["theirs", "colorTheirs"],
							["asked", "colorAsked"],
							["link", "colorLinks"],
							["good", "colorGood"],
							["warn", "colorWarn"],
							["bad", "colorBad"],
						] as const
					).map(([name, label]) => (
						<Color edit={edit} key={`${name}-${mode}`} label={t(label)} mode={mode} name={name} />
					))}
				</>,
			)}
			{fold(
				"type",
				t("groupType"),
				<>
					<Font edit={edit} label={t("typeText")} path="type.sans" />
					<Font edit={edit} empty={t("sameAsText")} label={t("typeTitles")} path="type.title" />
					<Font edit={edit} label={t("typeCode")} path="type.mono" />
					{slide(t("typeSize"), "type.size", 0.5)}
					{slide(t("typeReading"), "type.reading", 0.5)}
					{slide(t("typeWeight"), "type.weight", 25, String)}
					{slide(t("typeTitleSize"), "type.titleSize")}
					{slide(t("typeTitleWeight"), "type.titleWeight", 100, String)}
					<Check edit={edit} label={t("typeCaps")} path="type.caps" />
				</>,
			)}
			{fold(
				"shape",
				t("groupShape"),
				<>
					{slide(t("shapeRadius"), "shape.radius")}
					{slide(t("shapeBubble"), "shape.bubble")}
					{slide(t("shapeEdge"), "shape.edge", 0.01, percent)}
					{slide(t("shapeLine"), "shape.line", 0.5)}
					{slide(t("space"), "space", 0.05, percent)}
					{pick(t("shapeButtons"), "shape.buttons")}
					{pick(t("shapeControls"), "shape.controls")}
					{pick(t("shapePrimary"), "shape.primary")}
					{pick(t("shapeActive"), "shape.active")}
					{pick(t("shapeTitle"), "shape.title")}
					{pick(t("shapeDepth"), "shape.depth")}
					<Check edit={edit} label={t("shapeSheets")} path="shape.sheets" />
				</>,
			)}
			{fold(
				"chat",
				t("groupChat"),
				<>
					{pick(t("chatMine"), "chat.mine")}
					{pick(t("chatTheirs"), "chat.theirs")}
					{pick(t("paper"), "paper")}
					{pick(t("faces"), "faces")}
					{pick(t("motion"), "motion")}
				</>,
			)}
		</div>
	);
}
