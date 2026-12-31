// A skin in miniature: the app's own proportions drawn from the recipe's numbers, so two skins can be told apart at a
// glance. Inline styles, since every value is the skin's.

import type { CSSProperties } from "react";
import { palette } from "../engine/modes.ts";
import { type Mode, mix, type Recipe } from "../engine/recipe.js";
import styles from "./panel.module.css";

export function Mini({ recipe, mode }: { readonly recipe: Recipe; readonly mode: Mode }) {
	const p = palette(recipe, mode);
	const { shape, chat } = recipe;
	const corner = (px: number, most = 9) => `${Math.min(most, px / 2.4)}px`;
	const edge = `${shape.line === 0 ? 0 : 1}px solid ${mix(p.ground, p.ink, shape.edge)}`;
	const words = (share: number, color = p.ink, strength = 0.75): CSSProperties => ({
		inlineSize: `${share}%`,
		background: mix(p.ground, color, strength),
	});
	const mine: CSSProperties =
		chat.mine === "bubble" || chat.mine === "tint"
			? { background: p.mine }
			: chat.mine === "outline"
				? { border: `1px solid ${mix(p.ground, p.ink, Math.max(0.3, shape.edge))}` }
				: chat.mine === "rule"
					? { borderInlineStart: `2px solid ${p.accent}`, borderRadius: 0 }
					: {};
	const primary = shape.primary === "ink" ? p.ink : p.accent;
	return (
		<span aria-hidden="true" className={styles.mini} style={{ background: p.ground }}>
			<span className={styles.miniSide} style={{ background: p.panel, borderInlineEnd: edge }}>
				<i style={words(62)} />
				<i style={words(80, p.ink, 0.4)} />
				<i
					className={styles.miniRow}
					style={{
						background: shape.active === "invert" ? p.ink : shape.active === "bar" ? "none" : mix(p.panel, p.ink, 0.12),
						borderRadius: corner(shape.radius, 5),
						...(shape.active === "bar" ? { borderInlineStart: `2px solid ${p.accent}`, borderRadius: 0 } : {}),
					}}
				/>
				<i style={words(70, p.ink, 0.4)} />
			</span>
			<span className={styles.miniMain}>
				<span className={styles.miniMine} style={{ borderRadius: corner(shape.bubble), ...mine }}>
					<i style={{ background: chat.mine === "bubble" || chat.mine === "tint" ? p.onMine : p.ink }} />
				</span>
				<i style={words(74)} />
				<i style={words(58, p.ink, 0.5)} />
				<i style={words(22, p.link, 0.9)} />
				<span
					className={styles.miniBox}
					style={{ background: p.field, border: edge, borderRadius: corner(shape.bubble) }}
				>
					<i style={{ background: primary, borderRadius: shape.buttons === "pill" ? 9 : corner(shape.radius, 4) }} />
				</span>
			</span>
		</span>
	);
}
