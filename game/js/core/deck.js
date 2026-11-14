// Decks: which cards a player brings to a match, and what every deck needs (build, shuffle, draw).
// Data and logic only, no HTML, like everything in core/.
import { CARDS } from "./cards.js";
import { FACTIONS } from "./factions.js";
import { createCard } from "./create-card.js";
import { randomInt } from "./random.js";

// THE DECK RULES (docs/rules.md, section 4), the same as Gwent's. There's no largest deck: the player picks
// from all the cards they own, and never more copies of a card than its `count` in cards.js.
// The leader doesn't count, it has its own slot.
export const MIN_UNITS = 22; // at least this many unit cards
export const MAX_SPECIALS = 10; // at most this many special cards (horns, weather)

// A deck list: a leader, plus card id -> number of copies.
// THE DEFAULT DECK: a PLACEHOLDER, made of sample cards. The deck builder starts with it, the AI plays it, and
// ?hotseat / ?sandstorm use it. 23 units + 10 specials (the most allowed), with Spy (Informant), Horn (War Horn),
// Reveal (Falconer), Buff (War Drummer, Battle Poet, Siege Master), the weather (Sunstroke, Sandstorm, Rain)
// and the Decoy (2026-11-09: one Sandstorm and one Rain made room for it, specials are capped at 10).
// No Summon card since the Ghoul was removed (2026-11-08).
// IMPORTANT: every id here must exist in cards.js. If you delete a card there, take it out of here too.
export const DEFAULT_DECK = {
	name: "Default deck",
	leader: "scheherazade", // shown only: leader abilities come with factions (milestone 2)
	cards: {
		informant: 2, war_horn: 2, falconer: 2, swordsman: 3,
		camel_rider: 3, archer: 3, roc: 1, catapult: 3, ifrit: 2,
		war_drummer: 1, battle_poet: 2, siege_master: 1,
		ghoul: 3, shield_brother: 3, hakim: 1, // Summon, Bond, Resurrection (2026-11-14): 30 units now
		sunstroke: 2, sandstorm: 2, rain: 2, decoy: 2,
	},
};

// Checks a deck list against the deck rules. Gives back a list of problems, in words; an empty list means the
// deck is fine. The engine checks every deck before a match starts; the deck builder will show these as warnings.
export function checkDeck(deckList) {
	const problems = [];
	// A deck with a faction (the deck builder's) holds only that faction's cards and neutral ones. A deck
	// without one (DEFAULT_DECK) isn't checked for this.
	const faction = deckList.faction;
	if (faction && !FACTIONS[faction]) problems.push(`there is no faction "${faction}" in factions.js`);
	const otherFaction = (card) => faction && card.faction !== "neutral" && card.faction !== faction;

	const leader = CARDS[deckList.leader];
	if (!leader || leader.type !== "leader") problems.push(`"${deckList.leader}" is not a leader card in cards.js`);
	else if (otherFaction(leader)) problems.push(`the leader "${leader.name}" belongs to another faction`);

	let units = 0;
	let specials = 0;
	// Each entry is a pair: [card id, number of copies].
	for (const [id, copies] of Object.entries(deckList.cards)) {
		const card = CARDS[id];
		if (!card) problems.push(`there is no card "${id}" in cards.js`);
		else if (card.type === "unit") units += copies;
		else if (card.type === "special") specials += copies;
		else problems.push(`"${card.name}" is a leader: it goes in the leader slot, not in the deck`);
		if (card && card.type !== "leader" && copies > card.count) {
			problems.push(`it has ${copies} "${card.name}" cards, but you only own ${card.count}`);
		}
		if (card && otherFaction(card)) problems.push(`"${card.name}" belongs to another faction`);
	}
	if (units < MIN_UNITS) problems.push(`it needs at least ${MIN_UNITS} unit cards (it has ${units})`);
	if (specials > MAX_SPECIALS) problems.push(`it can have at most ${MAX_SPECIALS} special cards (it has ${specials})`);
	return problems;
}

// Turns a deck list into real cards for a match: one object per copy, numbered by the match (create-card.js).
export function buildDeck(deckList, match) {
	const deck = [];
	// Each entry is a pair: [card id, number of copies].
	for (const [id, copies] of Object.entries(deckList.cards)) {
		for (let i = 0; i < copies; i++) {
			deck.push(createCard(match, id));
		}
	}
	return deck;
}

// Mixes the cards in place, so every order is equally likely (the Fisher–Yates shuffle).
// From the last card down: swap it with a random card at or before it. That card is then settled,
// and the next step only mixes the cards in front of it.
// The random numbers come from the match's seed (random.js), so both computers online get the same order.
export function shuffle(cards, match) {
	for (let i = cards.length - 1; i > 0; i--) {
		const j = randomInt(match, i + 1); // a random spot from 0 to i (i included)
		const temp = cards[i];
		cards[i] = cards[j];
		cards[j] = temp;
	}
}

// Moves up to `count` cards from the top of one pile (index 0) to the end of another, and returns them.
// Drawing is draw(player.deck, player.hand). A "steal" ability could be draw(opponent.deck, player.hand).
// If the pile runs out, you just get fewer cards.
export function draw(from, to, count = 1) {
	const cards = from.splice(0, count);
	to.push(...cards);
	return cards;
}

// Puts a card back into a deck at a random spot (the redraw). There are deck.length + 1 spots: before the first
// card, between two cards, or after the last. The random spot comes from the match's seed, like the shuffle.
export function returnToDeck(deck, card, match) {
	const spot = randomInt(match, deck.length + 1);
	deck.splice(spot, 0, card);
}
