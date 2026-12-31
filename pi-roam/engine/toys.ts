// Toys: a project, or Pi, as a pixel character sixteen squares wide. The drawings are Skinner's own cast, the same in
// Hermes. `#` is body, `o` an eye; a digit before a row repeats it.

const BODIES = {
	moth: "..##........##.. ...##......##... ....##....##.... ###...####...### #####.####.##### ################ 3####oo####oo#### .##############. ..####.##.####.. .####..##..####. .###...##...###.",
	mushroom: ".....######..... ...##########... ..############.. .##############. 2################ .##############. ...##########... 3...#oo####oo#... ...##########... ....########....",
	kettle: ".......##....... .....######..... ...##########... #.############.. ################ 2.##oo####oo###.# .##oo####oo####. 2..############.. ...##########...",
	crab: "###..........### #.##........##.# ###..........### .#...######...#. .##.########.##. ..############.. 3..##oo####oo##.. ..############.. .##.########.##. .#...#....#...#.",
	jelly: "....########.... ..############.. .##############. ################ 3####oo####oo#### ################ 2.##.##.##.##.##. ..#..#.##.#..#..",
	bell: "2......####...... ....########.... ...##########... 3...#oo####oo#... 2..############.. 2################ ......####......",
	duck: "......#####..... .....#######.... .....#oo#oo#.... .....#oo#oo##### .....#oo#oo###.. ......#####..... #....########... ###.##########.. ##############.. .#############.. ..###########... ....##..##......",
	cloud: "......####...... ....########.... ...#########.##. ..############## .############### 3####oo####oo#### ################ .##############.",
	fish: "......####...... ...########...## ..##########.### .############### 2.#oo##oo######## .#oo##oo####.### ..##########..## ...########..... .....###........",
	boat: "........#....... ........##...... ........###..... ........####.... ........#####... ........######.. ........#....... ################ ##oo######oo#### 2.#oo######oo###. ..############..",
	house: ".......##...##.. ......####..##.. .....######.##.. ....##########.. ...##########... ..############.. .##############. 3...##oo##oo##... ...##########... 2...####..####...",
	cactus: ".......##....... .....######..... ....########.... .##.########.... .##.########.##. 2.##.#oo##oo#.##. .####oo##oo#.##. ..#############. ....##########.. 4....########....",
	tulip: "....#..##..#.... 2....########.... 3....#oo##oo#.... .....######..... .......##....... ..##...##...##.. ..####.##.####.. ...##########... .....######..... .......##.......",
	sprig: ".......##....... ..##..####..##.. .####.####.####. .##############. ..############.. ...##########... ....########.... ..############.. 3..##oo####oo##.. 2...##########...",
} as const;

export type Toy = keyof typeof BODIES;

/** The characters projects wear, one for each last digit of an id. */
export const TOYS = Object.keys(BODIES) as Toy[];

const rowsOf = (name: Toy): string[] =>
	BODIES[name].split(" ").flatMap((row) => Array<string>(Number.parseInt(row, 10) || 1).fill(row.replace(/^\d+/, "")));

/** The squares of some letters as one path, runs in a row joined. */
function draw(rows: readonly string[], letters: string, top: number): string {
	let path = "";
	for (const [y, row] of rows.entries())
		for (let x = 0; x < 16; ) {
			let run = 0;
			while (x + run < 16 && letters.includes(row[x + run] ?? ".")) run++;
			if (run > 0) path += `M${x} ${y + top}h${run}v1h-${run}z`;
			x += run || 1;
		}
	return path;
}

const image = (inside: string) =>
	`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${inside}</svg>`)}")`;

const BUSY =
	"<style>.e{transform-box:fill-box;transform-origin:center;animation:b 4.4s step-end infinite}.g{animation:r 3.2s step-end infinite}" +
	"@keyframes b{0%,56%{transform:none}57%{transform:scaleY(.33)}60%,100%{transform:none}}" +
	"@keyframes r{0%{transform:translateX(-1px)}25%{transform:none}50%{transform:translateX(1px)}75%{transform:translate(1px,-1px)}}" +
	"@media(prefers-reduced-motion:reduce){.e,.g{animation:none}}</style>";

/** A character in a colour; at work it looks around and blinks. */
export function toy(name: Toy, color: string, mood: "still" | "busy" = "still"): string {
	const rows = rowsOf(name);
	const top = (16 - rows.length) / 2;
	return image(
		`${mood === "busy" ? BUSY : ""}<path fill="${color}" d="${draw(rows, "#o", top)}"/>` +
			`<g class="g"><path class="e" fill="#fff" d="${draw(rows, "o", top)}"/></g>`,
	);
}
