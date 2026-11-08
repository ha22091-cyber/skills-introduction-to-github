// THE PICKER: a big chooser over the whole screen, like the reference's carousel. Up to 5 choices in a row, the one
// in the middle biggest, and what it is written out under it. Click a side one (or ← →, or the wheel) to bring it to
// the middle; click the middle one (or Enter) to choose it; click the dark background (or Esc) to close without
// choosing. The deck builder uses it for the faction and the leader. The look is in css/picker.css.
//
// It doesn't know what it shows. Whoever opens it gives:
//   items     the list to choose from (anything: card ids, faction ids, ...)
//   start     which item is in the middle first
//   render    item -> the element to show for it
//   describe  item -> { name, text }: the words under the middle one
//   onPick    item -> what happens when it's chosen
import { playSound } from "./audio.js";

const picker = document.getElementById("picker");
const row = document.getElementById("picker-row");

// The 5 places in the row, from 2 left of the middle to 2 right of it. Their size is in css/picker.css.
const SLOTS = ["far", "near", "middle", "near", "far"];

let open = null; // the picker that's showing: { items, index, render, describe, onPick }, or null

// main.js calls this once.
export function setupPicker() {
	// A click on the dark background closes it (not one on the text box or an empty place).
	picker.addEventListener("click", (event) => {
		if (event.target === picker || event.target === row) cancel();
	});
	// A right-click here only stops the browser's menu: no card view on top of the picker.
	picker.addEventListener("contextmenu", (event) => {
		event.preventDefault();
		event.stopPropagation();
	});
	const KEYS = {
		Escape: () => cancel(),
		Enter: () => choose(),
		ArrowLeft: () => moveTo(open.index - 1),
		ArrowRight: () => moveTo(open.index + 1),
	};
	document.addEventListener("keydown", (event) => {
		if (!open || !KEYS[event.key]) return;
		// The button that opened the picker still has the keyboard focus: without this, Enter would also "click"
		// it again and open the picker right back up.
		event.preventDefault();
		KEYS[event.key]();
	});
	// The wheel, like the card view: one step at most every 150 ms (a touchpad sends many wheel events at once).
	let waiting = false;
	picker.addEventListener("wheel", (event) => {
		if (!open || waiting) return;
		waiting = true;
		setTimeout(() => (waiting = false), 150);
		moveTo(open.index + (event.deltaY > 0 ? 1 : -1));
	});
}

export function openPicker(title, { items, start = 0, render, describe, onPick }) {
	open = { items, index: start, render, describe, onPick };
	document.getElementById("picker-title").textContent = title;
	picker.hidden = false;
	playSound("explaining");
	draw();
}

// Draws the 5 places around the current item. A place with no item (the list's start or end) stays empty but
// keeps its space, so the middle one is always in the middle.
function draw() {
	const slots = SLOTS.map((size, i) => {
		const slot = document.createElement("div");
		slot.className = `picker-slot ${size}`;
		const at = open.index + i - 2;
		if (at < 0 || at >= open.items.length) return slot;
		slot.append(open.render(open.items[at]));
		slot.addEventListener("click", () => {
			if (at === open.index) choose();
			else moveTo(at);
		});
		return slot;
	});
	row.replaceChildren(...slots);
	const info = open.describe(open.items[open.index]);
	document.getElementById("picker-name").textContent = info.name;
	document.getElementById("picker-text").textContent = info.text;
}

function moveTo(index) {
	if (index < 0 || index >= open.items.length || index === open.index) return;
	open.index = index;
	playSound("card");
	draw();
}

function choose() {
	const { items, index, onPick } = open;
	close();
	onPick(items[index]);
}

function cancel() {
	playSound("discard");
	close();
}

function close() {
	open = null;
	picker.hidden = true;
	row.replaceChildren();
}
