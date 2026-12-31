// After a skin is put on: "Keep it?" for twenty seconds, then it comes off by itself. It stands in the browser's top
// layer inside a closed shadow root with colours of its own, so no skin can hide, move or recolour it.

/** How long a person has to say so. */
export const KEEP_SECONDS = 20;

const LOOK = `
:host { all: initial; }
div { display: flex; align-items: center; gap: 6px; padding: 6px 6px 6px 16px; border-radius: 12px; max-inline-size: calc(100vw - 32px); box-sizing: border-box; background: #1b1b1b; color: #fff; font: 13px/18px system-ui, sans-serif; box-shadow: 0 0 0 1px rgb(255 255 255 / .16), 0 12px 32px rgb(0 0 0 / .35); }
span { margin-inline-end: 10px; }
i { font-style: normal; color: #b9b9b9; font-variant-numeric: tabular-nums; }
button { all: unset; flex: none; box-sizing: border-box; min-block-size: 30px; padding: 6px 12px; border-radius: 7px; cursor: pointer; color: #fff; }
button:hover { background: rgb(255 255 255 / .12); }
button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
.keep { background: #fff; color: #111; }
.keep:hover { background: #e6e6e6; }
@media (pointer: coarse) { button { min-block-size: 44px; padding-inline: 16px; } }
`;

const PLACE: Readonly<Record<string, string>> = {
	all: "initial",
	position: "fixed",
	inset: "auto auto max(28px, env(safe-area-inset-bottom)) 50%",
	translate: "-50% 0",
	margin: "0",
	border: "0",
	padding: "0",
	background: "none",
	overflow: "visible",
	opacity: "1",
	visibility: "visible",
	"pointer-events": "auto",
};

/** Asks; answers a function that takes the question away without an answer. */
export function askKeep(
	words: {
		readonly ask: string;
		readonly left: (seconds: number) => string;
		readonly back: string;
		readonly keep: string;
	},
	{ onKeep, onBack }: { readonly onKeep: () => void; readonly onBack: () => void },
): () => void {
	const host = document.createElement("div");
	host.setAttribute("popover", "manual");
	host.setAttribute("data-skinner-keep", "");
	for (const [name, value] of Object.entries(PLACE)) host.style.setProperty(name, value, "important");
	const root = host.attachShadow({ mode: "closed" });
	const look = new CSSStyleSheet();
	look.replaceSync(LOOK);
	root.adoptedStyleSheets = [look];

	const bar = document.createElement("div");
	bar.setAttribute("role", "alertdialog");
	bar.setAttribute("aria-label", words.ask);
	const said = document.createElement("span");
	const asks = document.createElement("b");
	asks.style.fontWeight = "500";
	asks.setAttribute("role", "status");
	const left = document.createElement("i");
	left.setAttribute("aria-hidden", "true");
	said.append(asks, " ", left);
	const button = (label: string, name: string, act: () => void) => {
		const made = document.createElement("button");
		made.type = "button";
		made.className = name;
		made.textContent = label;
		made.addEventListener("click", act);
		return made;
	};
	bar.append(said, button(words.back, "back", () => onBack()), button(words.keep, "keep", () => onKeep()));
	root.append(bar);
	document.documentElement.append(host);
	host.showPopover?.();
	asks.textContent = words.ask;

	// By the clock, not by counting: a page in the background is called less often
	const until = Date.now() + KEEP_SECONDS * 1_000;
	const say = () => {
		const seconds = Math.ceil((until - Date.now()) / 1_000);
		if (seconds <= 0) onBack();
		else left.textContent = words.left(seconds);
	};
	say();
	const timer = setInterval(say, 250);
	return () => {
		clearInterval(timer);
		host.remove();
	};
}
