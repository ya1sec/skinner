// Signs: an agent, or a project, as up to nine small squares. The drawings are Skinner's. Each is a mask, so its colour
// is an ordinary CSS colour that follows light and dark.

const MARKS = {
	ring: "111101111",
	stair: "100110111",
	kite: "010101010",
	steps: "001011110",
	posts: "101101111",
	bars: "111000111",
	cross: "010111010",
	turn: "110011110",
	aitch: "101111101",
	arrow: "010111101",
	hook: "111100110",
	wave: "110010011",
	tee: "111010010",
	gate: "111101101",
	cup: "111001111",
	flag: "111110100",
	saltire: "101010101",
} as const;

export type Sign = keyof typeof MARKS;

/** The signs projects wear, one for each last digit of an id. */
export const SIGNS = (Object.keys(MARKS) as Sign[]).slice(0, 16);

/** The colours signs wear, in the order neighbours in a list should differ. */
export const HUES = ["#0190fe", "#f5462b", "#a651f0", "#e8a200", "#13b3a0", "#ee3e9e", "#3fbf75", "#f28a2e"] as const;

/** One square of a sign, nine to a grid of 12: 3 wide, 1.5 apart, corners barely off. */
function square(index: number): string {
	const x = (index % 3) * 4.5 + 0.75;
	const y = Math.floor(index / 3) * 4.5;
	const corner = (dx: number, dy: number) => `a.75 .75 0 0 1 ${dx} ${dy}`;
	return `M${x} ${y}h1.5${corner(0.75, 0.75)}v1.5${corner(-0.75, 0.75)}h-1.5${corner(-0.75, -0.75)}v-1.5${corner(0.75, -0.75)}z`;
}

const image = (inside: string) =>
	`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12">${inside}</svg>`)}")`;

/** A sign at rest: its own squares, for a mask, or in a colour of its own. */
export function sign(name: Sign, color?: string): string {
	const lit = [...MARKS[name]].flatMap((bit, index) => (bit === "1" ? [square(index)] : []));
	return image(`<path${color === undefined ? "" : ` fill="${color}"`} d="${lit.join("")}"/>`);
}

/** Any of the nine squares, or `all` of them, for a mask. */
export function squares(which: "all" | readonly number[]): string {
	const list = which === "all" ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : which;
	return image(`<path d="${list.map(square).join("")}"/>`);
}
