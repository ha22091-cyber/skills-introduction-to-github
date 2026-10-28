// Decks: which cards a player brings to a match, and what every deck needs (build, shuffle, draw).
// Data and logic only, no HTML, like everything in core/.
import { createCard } from "./create-card.js";

// Deck lists: a leader, plus card id -> number of copies. The deck builder will make these later.
// For now, two samples: the same cards, different leaders. The Informant (spy) and the War Horn come first,
// so they're in your starting hand while there's no shuffle.
const SAMPLE_CARDS = {
	informant: 2, war_horn: 2,
	swordsman: 3, camel_rider: 2, ghoul: 2, archer: 3, falconer: 2, roc: 1, catapult: 2, ifrit: 1,
};

export const DECKS = {
	storyteller: { name: "Storyteller's deck", leader: "scheherazade", cards: SAMPLE_CARDS },
	king:        { name: "King's deck",        leader: "shahryar",     cards: SAMPLE_CARDS },
};

// Turns a deck list into real cards: one object per copy.
export function buildDeck(deckList) {
	const deck = [];
	// Each entry is a pair: [card id, number of copies].
	for (const [id, copies] of Object.entries(deckList.cards)) {
		for (let i = 0; i < copies; i++) {
			deck.push(createCard(id));
		}
	}
	return deck;
}

// Mixes the cards in place, so every order is equally likely.
export function shuffle(cards) {
	// TODO(human): write the Fisher–Yates shuffle here. Until then, decks stay in list order.
}

// Moves up to `count` cards from the top of one pile (index 0) to the end of another, and returns them.
// Drawing is draw(player.deck, player.hand). A "steal" ability could be draw(opponent.deck, player.hand).
// If the pile runs out, you just get fewer cards.
export function draw(from, to, count = 1) {
	const cards = from.splice(0, count);
	to.push(...cards);
	return cards;
}
