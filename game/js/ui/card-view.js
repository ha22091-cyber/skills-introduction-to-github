// THE CARD VIEW: right-click any card, yours or your opponent's, on the board or in the deck builder, to see it
// big in the middle of the screen, with its row, power and what its ability does. The other cards in the same
// place (the same row, your hand, the same panel) wait at its sides: ← →, the mouse wheel or a click on one goes
// to it. A pile that shows only its top card (a discard pile) goes through ALL its cards (showWholePile).
// Any click, a right-click or Esc closes it.
// It's the picker (js/ui/picker.js) with nothing to choose: one carousel for choosing and for looking, like the
// reference's. This file only decides WHICH cards to show; the picker does the showing, the keys and the wheel.
import { createCardElement, getCardData, abilityIconFile } from "./card-factory.js";
import { ABILITIES } from "../core/abilities.js";
import { openPicker } from "./picker.js";

const ROW_NAMES = { close: "Close combat", ranged: "Ranged", siege: "Siege" };
const piles = new Map(); // zone id -> { label, cardsOf }: zones that show only part of their cards

// A zone that shows only its top card (a discard pile): right-clicking it goes through all its cards, oldest first,
// starting at the newest (the one on top). cardsOf() gives the whole pile when it's right-clicked.
// match-flow.js sets this up for both discard piles.
export function showWholePile(zoneId, pileLabel, cardsOf) {
	piles.set(zoneId, { label: pileLabel, cardsOf: cardsOf });
}

// main.js calls this once: from then on, a right-click on a card opens the view.
export function setupCardView() {
	document.addEventListener("contextmenu", (event) => {
		const el = event.target.closest(".card");
		const card = el ? getCardData(el) : undefined;
		if (!card) return; // not a card, or a face-down one (a card back knows nothing about its card)

		// A discard pile: all its cards. Anywhere else: every card in the same zone, in the order they sit on the screen.
		const pile = piles.get(el.parentElement.id);
		if (pile) {
			const all = pile.cardsOf();
			openCardView(all, all.length - 1, pile.label);
			return;
		}
		// Hidden cards (a deck builder card with no copies left) aren't on the screen, so they're skipped.
		// So are face-down cards (the opponent's hand): they have no card data.
		const zoneCards = [...el.parentElement.children].filter((c) => !c.hidden).map(getCardData).filter(Boolean);
		openCardView(zoneCards, zoneCards.indexOf(card));
	});
}

// Opens the view on a list of cards, with the one at `start` in the middle. label: what the cards are, shown as
// the title ("Your discard pile"); empty for a row or your hand.
// Right-clicking a card does this; so does Reveal, with the opponent's hand.
export function openCardView(list, start = 0, label = "") {
	if (start < 0 || start >= list.length) return; // nothing to show (an empty pile, or a card that isn't in the list)
	openPicker(label, {
		items: list,
		start: start,
		render: bigCard,
		describe: describeCard,
		moveSound: "explaining", // every card you go to makes the "explaining" sound, like opening the view
	});
}

// The same big carousel, for CHOOSING one of these cards (Resurrection: a unit in your discard pile). One must
// be chosen: it can't be closed. onPick(card) gets the chosen card. It starts on the last card of the list.
export function chooseCard(title, list, onPick) {
	openPicker(title, {
		items: list,
		start: list.length - 1,
		render: bigCard,
		describe: describeCard,
		onPick: onPick,
		required: true,
	});
}

function bigCard(card) {
	const el = createCardElement(card);
	el.classList.add("big"); // the big card design, with its quote (css/card.css); the picker sets its size
	return el;
}

// The words under the card: its row and power, then its ability's name and what it does.
function describeCard(card) {
	let meta = `${card.legendary ? "Legendary · " : ""}${ROW_NAMES[card.row]} · Power ${card.power}`;
	if (card.type === "leader") meta = "Leader";
	if (card.type === "special") meta = "Special card";
	const ability = ABILITIES[card.ability];
	const legendaryNote = "Immune to weather, Scorch, buffs, horns, and card abilities.";
	let name = ability ? ability.name : card.legendary ? "Legendary" : "No special ability";
	let text = ability ? ability.description : card.legendary ? legendaryNote : "This card simply adds its power to its row.";
	if (ability && card.legendary) text = `${legendaryNote} ${text}`;
	return {
		meta: `${card.name} · ${meta}`,
		name: name,
		text: text,
		icon: ability && card.type !== "leader" ? abilityIconFile(card.ability) : null, // its icon (leaders have none)
	};
}
