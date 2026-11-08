// THE CARD VIEW: right-click any card, yours or your opponent's, to see it big on the right side of the board,
// with its row, power and what its ability does. Then ← and → (or the mouse wheel, or the arrows beside the
// card) go through the other cards in the same place, left to right: the same row, your hand, ...
// A pile that shows only its top card (a discard pile) goes through ALL its cards instead (showWholePile).
// A click anywhere, a right-click away from the cards, or Esc closes it. The look is in css/card.css.
import { createCardElement, getCardData } from "./card-factory.js";
import { ABILITIES } from "../core/abilities.js";
import { playSound } from "./audio.js";

const ROW_NAMES = { close: "Close combat", ranged: "Ranged", siege: "Siege" };
const view = document.getElementById("card-view");
const prevButton = document.getElementById("view-prev");
const nextButton = document.getElementById("view-next");

let cards = []; // the cards you can go through: everything in the place you right-clicked, left to right
let index = 0; // which of them is showing
let label = ""; // what the cards are, e.g. "Your discard pile" (empty for a row or your hand)
const piles = new Map(); // zone id -> { label, cardsOf }: zones that show only part of their cards

// A zone that shows only its top card (a discard pile): right-clicking it goes through all its cards, oldest first,
// starting at the newest (the one on top). cardsOf() gives the whole pile when it's right-clicked.
// match-flow.js sets this up for both discard piles.
export function showWholePile(zoneId, pileLabel, cardsOf) {
	piles.set(zoneId, { label: pileLabel, cardsOf: cardsOf });
}

// main.js calls this once: from then on, right-clicks, clicks, keys and the wheel open, move and close the view.
export function setupCardView() {
	document.addEventListener("contextmenu", (event) => {
		if (event.target.closest("#card-view")) return; // a right-click on the big card itself changes nothing
		const el = event.target.closest(".card");
		const card = el ? getCardData(el) : undefined;
		if (!card) {
			hideCardView();
			return;
		}
		// A discard pile: all its cards. Anywhere else: every card in the same zone, in the order they sit on the screen.
		const pile = piles.get(el.parentElement.id);
		if (pile) {
			const all = pile.cardsOf();
			openCardView(all, all.length - 1, pile.label);
			return;
		}
		// Hidden cards (a deck builder card with no copies left) aren't on the screen, so they're skipped.
		const zoneCards = [...el.parentElement.children].filter((c) => !c.hidden).map(getCardData);
		openCardView(zoneCards, zoneCards.indexOf(card));
	});
	document.addEventListener("click", hideCardView);
	document.addEventListener("keydown", (event) => {
		if (view.hidden) return;
		if (event.key === "Escape") hideCardView();
		if (event.key === "ArrowLeft") step(-1);
		if (event.key === "ArrowRight") step(1);
	});

	// The mouse wheel: down = the next card. A touchpad sends many wheel events at once, so after each step the
	// wheel waits 150 ms (0.15 seconds) before it can step again.
	let waiting = false;
	document.addEventListener("wheel", (event) => {
		if (view.hidden || waiting) return;
		waiting = true;
		setTimeout(() => (waiting = false), 150);
		step(event.deltaY > 0 ? 1 : -1);
	});

	// The arrows beside the big card. stopPropagation: the click stops here and doesn't reach the document,
	// whose click listener (above) would close the view.
	prevButton.addEventListener("click", (event) => {
		event.stopPropagation();
		step(-1);
	});
	nextButton.addEventListener("click", (event) => {
		event.stopPropagation();
		step(1);
	});
}

// Opens the view on a list of cards, showing the one at `start`. pileLabel: what the cards are, shown in the info box
// ("Your discard pile"). Right-clicking a card does this; so does Reveal, with the opponent's hand. Whoever calls it
// from a click must stop that click (event.stopPropagation()), or the document's click listener closes the view
// again right away.
export function openCardView(list, start = 0, pileLabel = "") {
	if (list.length === 0) return;
	cards = list;
	index = start;
	label = pileLabel;
	showCurrent();
}

// One card to the left (-1) or right (+1). It stops at the first and last card.
function step(direction) {
	const next = index + direction;
	if (next < 0 || next >= cards.length) return;
	index = next;
	showCurrent();
}

// Shows the current card, with its sound: every time the view opens or goes to another card, yours or your opponent's.
function showCurrent() {
	playSound("explaining");
	const card = cards[index];
	const big = createCardElement(card);
	big.classList.add("big");
	document.getElementById("view-card").replaceChildren(big);

	let what = `${ROW_NAMES[card.row]} · Power ${card.power}`;
	if (card.type === "leader") what = "Leader";
	if (card.type === "special") what = "Special card";
	const ability = ABILITIES[card.ability];
	const info = [
		line("p", "view-meta", what),
		line("h3", "", ability ? ability.name : "No special ability"),
		line("p", "", ability ? ability.description : ""),
	];
	// "Your discard pile · 3 / 7": where you are. Without a label, only when there's more than one card.
	const count = `${index + 1} / ${cards.length}`;
	if (label) info.unshift(line("span", "view-count", `${label} · ${count}`));
	else if (cards.length > 1) info.unshift(line("span", "view-count", count));
	document.getElementById("view-info").replaceChildren(...info);

	// No arrow where there's no card to go to.
	prevButton.disabled = index === 0;
	nextButton.disabled = index === cards.length - 1;
	view.hidden = false;
}

function hideCardView() {
	view.hidden = true;
}

// One line of the info box: an element with a class and some text.
function line(tag, className, text) {
	const el = document.createElement(tag);
	el.className = className;
	el.textContent = text;
	return el;
}
