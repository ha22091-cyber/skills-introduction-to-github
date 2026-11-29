// THE PICKER: a big carousel over the whole screen, like the reference's. Up to 5 things in a row, the one in the
// middle biggest, and what it is written out under it. Click a side one (or ← →, or the wheel) to bring it to the
// middle. It has two jobs:
//   CHOOSING  (the deck builder's faction and leader): click the middle one, or press Enter, to choose it.
//             A click on the dark background, or Esc, closes it without choosing.
//   LOOKING   (the card view, js/ui/card-view.js: right-click any card): there's nothing to choose, so any
//             click, a right-click, Enter or Esc closes it.
// Which job it does depends on one thing: whether whoever opened it gave an onPick.
// The look is in css/picker.css.
//
// It doesn't know what it shows. Whoever opens it gives:
//   items      the list (anything: cards, card ids, faction ids, ...)
//   start      which item is in the middle first
//   render     item -> the element to show for it
//   describe   item -> { name, text, meta, icon }: the words under the middle one (meta: a small line on top, optional;
//              icon: an ability's icon file in assets/icons/, shown before the name, optional)
//   onPick     item -> what happens when it's chosen. Left out: the picker is only for looking
//   required   true: one MUST be chosen, so Esc and a click on the background don't close it (Resurrection)
//   moveSound  the sound of going to another item ("card" if left out)
import { playSound } from "./audio.js";

const picker = document.getElementById("picker");
const row = document.getElementById("picker-row");

// The 5 places in the row, from 2 left of the middle to 2 right of it. Their size is in css/picker.css.
const SLOTS = ["far", "near", "middle", "near", "far"];
const HINTS = {
	choosing: "Click the middle one to choose · click a side one, or ← →, to look · Esc to close",
	required: "Click the middle one to choose · click a side one, or ← →, to look",
	looking: "← → or the mouse wheel: the other cards · click, right-click or Esc to close",
};

let open = null; // the picker that's showing: { title, items, index, render, describe, onPick, required, moveSound }, or null

// main.js calls this once.
export function setupPicker() {
	// Choosing: a click on the dark background closes it (not one on the text box or an empty place).
	// Looking: any click closes it. (A click on one of the 5 places never gets here: see draw.)
	picker.addEventListener("click", (event) => {
		if (!open) return;
		if (!open.onPick) close();
		else if (event.target === picker || event.target === row) cancel();
	});
	// A right-click here never opens the browser's menu or another card view on top. Looking: it closes the view.
	picker.addEventListener("contextmenu", (event) => {
		event.preventDefault();
		event.stopPropagation();
		if (open && !open.onPick) close();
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
	// The wheel: one step at most every 150 ms (a touchpad sends many wheel events at once).
	let waiting = false;
	picker.addEventListener("wheel", (event) => {
		if (!open || waiting) return;
		waiting = true;
		setTimeout(() => (waiting = false), 150);
		moveTo(open.index + (event.deltaY > 0 ? 1 : -1));
	});
}

export function openPicker(title, { items, start = 0, render, describe, onPick = null, required = false, moveSound = "card" }) {
	if (items.length === 0) return;
	open = { title, items, index: start, render, describe, onPick, required, moveSound };
	const hint = !onPick ? HINTS.looking : required ? HINTS.required : HINTS.choosing;
	document.getElementById("picker-hint").textContent = hint;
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
		slot.addEventListener("click", (event) => {
			event.stopPropagation(); // the click stops here: the picker's own click listener (above) doesn't see it
			if (at === open.index) choose();
			else moveTo(at);
		});
		return slot;
	});
	row.replaceChildren(...slots);

	// The title. Looking through several cards, it also says where you are: "Your discard pile · 3 / 7".
	const parts = [open.title];
	if (!open.onPick && open.items.length > 1) parts.push(`${open.index + 1} / ${open.items.length}`);
	document.getElementById("picker-title").textContent = parts.filter(Boolean).join(" · ");

	const info = open.describe(open.items[open.index]);
	document.getElementById("picker-meta").textContent = info.meta || "";
	// The name, with the ability's icon in front of it when there is one (the card view, the leader choice).
	const name = document.getElementById("picker-name");
	name.textContent = info.name;
	if (info.icon) {
		const icon = document.createElement("img");
		icon.className = "picker-icon";
		icon.src = `assets/icons/${info.icon}`;
		icon.alt = "";
		name.prepend(icon);
	}
	document.getElementById("picker-text").textContent = info.text;
}

function moveTo(index) {
	if (index < 0 || index >= open.items.length || index === open.index) return;
	open.index = index;
	playSound(open.moveSound);
	draw();
}

// Click the middle one, or Enter: choose it. With nothing to choose (looking), it just closes.
function choose() {
	const { items, index, onPick } = open;
	close();
	if (onPick) onPick(items[index]);
}

// Esc, or a click on the background. Choosing: it makes the "put back" sound. Looking: it closes quietly.
// When one must be chosen (required), nothing happens.
function cancel() {
	if (open.required) return;
	if (open.onPick) playSound("discard");
	close();
}

function close() {
	open = null;
	picker.hidden = true;
	row.replaceChildren();
}
