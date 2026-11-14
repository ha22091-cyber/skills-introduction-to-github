// Turns a card id from cards.js into a real card for a match: a copy of its data, plus a uid that no other
// card in the match has. It also checks all of cards.js once when the game loads, and prints a clear message in the
// Console (F12) for each mistake. Data only, no HTML, like everything in core/.
import { CARDS, ROWS } from "./cards.js";
import { ABILITIES } from "./abilities.js";
import { FACTIONS } from "./factions.js";

// Every card block in cards.js has exactly these fields, in this order.
const FIELDS = ["name", "faction", "type", "row", "power", "ability", "group", "image", "count", "quote"];
const TYPES = ["unit", "leader", "special"];

// Two "archer" cards in a deck are two separate objects with different uids, so the game can tell them apart.
// The match counts its own cards (match.nextUid, starting at 1). So every match numbers its cards the same way on
// every computer, and a move like { uid: 17 } means the same card on both.
export function createCard(match, id) {
	const data = CARDS[id];
	if (!data) throw new Error(`There is no card "${id}" in cards.js`);
	return { ...data, id: id, uid: match.nextUid++ };
}

// The check, once when the game loads.
for (const [id, card] of Object.entries(CARDS)) {
	const problem = (text) => console.error(`cards.js, card "${id}": ${text}`);

	for (const field of FIELDS) {
		if (!(field in card)) problem(`the field "${field}" is missing (write ${field}: "" if it's empty).`);
	}
	for (const field in card) {
		if (!FIELDS.includes(field)) problem(`"${field}" is not a card field (a typo?). Fields: ${FIELDS.join(", ")}.`);
	}

	if (!card.name) problem("it needs a name.");
	if (card.faction !== "neutral" && !FACTIONS[card.faction]) {
		problem(`faction must be "neutral" or a faction id from factions.js (${Object.keys(FACTIONS).join(", ")}), not "${card.faction}".`);
	}
	if (!TYPES.includes(card.type)) problem(`type must be "unit", "leader" or "special", not "${card.type}".`);
	const ability = ABILITIES[card.ability];
	if (card.ability && !ability) problem(`there is no ability "${card.ability}" in abilities.js.`);
	if (card.ability === "summon" && !card.group) problem('Summon needs a group, like group: "ghouls".');
	if (card.ability === "buff" && card.type !== "unit") problem('a buff goes on unit cards: type: "unit".');
	if (card.ability === "bond" && !card.group) problem('Bond needs a group, like group: "brothers" (the same on every card of the team).');
	if (card.ability === "bond" && card.type !== "unit") problem('Bond goes on unit cards: type: "unit".');
	if (card.ability === "resurrection" && card.type !== "unit") problem('Resurrection goes on unit cards: type: "unit".');
	if (ability && ability.needsWish && card.type !== "special") problem('the wish goes on special cards: type: "special".');
	if (ability && ability.weatherRow && card.type !== "special") problem('weather goes on special cards: type: "special".');
	if (ability && ability.chooseRow && card.type !== "special") problem('the horn goes on special cards: type: "special".');
	if (ability && ability.targetsOwnUnit && card.type !== "special") problem('the decoy goes on special cards: type: "special".');
	if (card.type !== "leader" && !(Number.isInteger(card.count) && card.count > 0)) {
		problem("count must be how many copies you own, a whole number like count: 3.");
	}

	if (card.type !== "unit") continue; // leaders and specials have no row or power
	if (!ROWS.includes(card.row)) problem(`row must be "close", "ranged" or "siege", not "${card.row}".`);
	if (typeof card.power !== "number") problem("power must be a number, like power: 5.");
}
