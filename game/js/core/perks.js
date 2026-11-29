// THE FACTION PERKS and THE LEADERS' SIDE PERKS (2026-11-29, the user's design). A faction's perk works in every
// match its deck plays (factions.js says which perk: perk: "hammurabi"); a leader's side perk works whenever that
// leader is in your deck, whatever the faction. The engine (core/game.js) calls the functions below at the right
// moments. Rules only, no HTML, like everything in core/. Full story with examples: docs/perks.md
//
//   hammurabi  OLD MESOPOTAMIA, Code of Hammurabi. A tied round is YOUR win: the opponent loses a life, you don't.
//              When that happens, before the next round's first turn you look at the top 3 cards of your deck
//              and keep 1 in your hand. The other 2 go to the bottom of the deck, in the same order (user,
//              2026-11-29). Two Mesopotamian decks: a tie stays a tie (both lose a life), the law can't favor both.
//   restless   MONSTERS, Restless Shapeshifters. At the end of each round, one of your units, picked at random,
//              stays on your board for the next round. It starts that round fresh: boosts and losses are gone.
//              ONCE PER MATCH, if the unit that stayed is a shapeshifter, you can click it on your turn: it changes
//              shape, and you swap a card of your hand for a random card of your deck. A free action: your turn
//              goes on after it (user, 2026-11-29). Shapeshifters: a card with the Shapeshifter ability (the
//              Desert Stranger turns into its true form) or a card with several forms (Tantal takes another of
//              its pictures; its power stays the same). Any other unit (a Genie, a ghoul...) only stays.
//   raiders    ARABS, Desert Raiders. You win a round: you draw 1 card, the spoils of the raid.
//
// The perks that happen between two rounds leave a note for the screen in match.perkNotes (see nextRound in
// game.js): [{ seat, perk: "restless", uid }, { seat, perk: "raiders" }, { seat, perk: "scheherazade" }].
import { CARDS, ROWS } from "./cards.js";
import { FACTIONS } from "./factions.js";
import { ABILITIES, stayOnBoard } from "./abilities.js";
import { randomInt } from "./random.js";
import { draw, returnToDeck } from "./deck.js";

const SEATS = ["p1", "p2"];
const HAMMURABI_LOOKS_AT = 3; // how many cards off the top of the deck the Code of Hammurabi shows

// THE LEADERS' SIDE PERKS: the leader's id in cards.js -> its name and what it does (the card view, the deck
// builder and the codex show these words).
//   scheherazade  One More Night: you lose a round (a tie counts too: you lost a life), you draw 1 card. With the
//                 Arabs she draws a card whether they win or lose: a comeback leader.
export const LEADER_PERKS = {
	scheherazade: {
		name: "One More Night",
		description: "When you lose a round (a tie counts too), you draw 1 card: one more night, one more story.",
	},
};

// The perk of a player's faction ("hammurabi", "restless", "raiders"), or null.
export function perkOf(player) {
	const faction = FACTIONS[player.faction];
	return faction ? faction.perk : null;
}

// ---------- The end of a round ----------

// THE CODE OF HAMMURABI: who wins a tied round. The one Mesopotamian player, or null (none, or both).
export function tieWinner(match) {
	const lawful = SEATS.filter((seat) => perkOf(match[seat]) === "hammurabi");
	return lawful.length === 1 ? lawful[0] : null;
}

// RESTLESS SHAPESHIFTERS, at the end of a round: for each Monsters player with a unit on the board, one unit picked
// at random (the match's own random numbers, so both computers pick the same one online). It's remembered in
// player.kept (its uid), for the shapeshift. Gives back { p1: card, p2: card } (a seat with no pick is left out).
// Any unit can stay: a legendary one too, or a spy the opponent put on your side. Not a Decoy (it isn't a unit).
export function pickUnitsToKeep(match) {
	const kept = {};
	for (const seat of SEATS) {
		const player = match[seat];
		player.kept = null;
		if (perkOf(player) !== "restless") continue;
		const units = ROWS.flatMap((row) => player.rows[row]).filter((c) => c.type === "unit");
		if (units.length === 0) continue;
		const unit = units[randomInt(match, units.length)];
		player.kept = unit.uid;
		kept[seat] = unit;
	}
	return kept;
}

// After the board is cleared: the units that stayed start the new round fresh (abilities.js, stayOnBoard). It waits
// until BOTH sides are cleared, because an Old Man leaving the board gives back what he squeezed out of his card.
// Two passes for the same reason: an Old Man who stays (both players Monsters) lets go of the unit that stayed on
// the other side, so every boost is wiped only after every Old Man has let go.
export function settleKeptUnits(match, kept) {
	const units = SEATS.map((seat) => kept[seat]).filter(Boolean);
	for (const unit of units) stayOnBoard(match, unit);
	for (const unit of units) delete unit.boost;
	return SEATS.filter((seat) => kept[seat]).map((seat) => ({ seat: seat, perk: "restless", uid: kept[seat].uid }));
}

// DESERT RAIDERS and ONE MORE NIGHT: the cards drawn because of the round that just ended (`last`, its entry in
// match.rounds). Nothing is drawn from an empty deck (and then there's no note).
export function roundEndDraws(match, last) {
	const notes = [];
	for (const seat of SEATS) {
		const player = match[seat];
		const won = last.winner === seat;
		if (won && perkOf(player) === "raiders" && draw(player.deck, player.hand).length > 0) {
			notes.push({ seat: seat, perk: "raiders" });
		}
		const leader = player.leader ? player.leader.id : null;
		if (!won && leader === "scheherazade" && draw(player.deck, player.hand).length > 0) {
			notes.push({ seat: seat, perk: "scheherazade" });
		}
	}
	return notes;
}

// THE CODE OF HAMMURABI, before the next round: the choice of one of the top 3 cards (match.choice), or null when
// the last round wasn't won by the law, or the deck is empty. `perk` tells the engine this choice isn't a card's
// ability: the card goes to the hand, and the round's first turn comes after it.
export function hammurabiChoice(match, last) {
	if (last.perk !== "hammurabi") return null;
	const deck = match[last.winner].deck;
	if (deck.length === 0) return null;
	const cards = deck.slice(0, HAMMURABI_LOOKS_AT).map((c) => c.uid);
	return { seat: last.winner, perk: "hammurabi", from: "deck", cards: cards };
}

// The card was chosen: it goes to the hand, the others on offer go to the bottom of the deck, in the same order.
export function keepChosenCard(match, choice, chosen) {
	const player = match[choice.seat];
	const offered = choice.cards.map((uid) => player.deck.find((c) => c.uid === uid)).filter(Boolean);
	for (const card of offered) player.deck.splice(player.deck.indexOf(card), 1);
	player.hand.push(chosen);
	player.deck.push(...offered.filter((c) => c !== chosen));
}

// ---------- The shapeshift (Monsters, once per match) ----------

// The unit that stayed on `seat`'s board from the last round, if it's still there (a Decoy could have taken it
// back to the hand, Scorch could have burnt it), or null.
export function keptUnit(match, seat) {
	const uid = match[seat].kept;
	if (!uid) return null;
	for (const row of ROWS) {
		const card = match[seat].rows[row].find((c) => c.uid === uid && c.type === "unit");
		if (card) return card;
	}
	return null;
}

// Can this card change shape? A Shapeshifter that hasn't turned yet, or a card with more than one form (Tantal).
export function canChangeShape(card) {
	if (card.ability === "shapeshift" && CARDS[card.transformsInto]) return true;
	return Array.isArray(card.images) && card.images.length > 1;
}

// Could `seat` use the shapeshift now, leaving the turn aside? (game.js checks the turn; the board makes the card
// glow with this.) A Monsters player who hasn't used it yet, whose kept unit is on the board and can change shape.
export function canShapeshift(match, seat) {
	const player = match[seat];
	if (perkOf(player) !== "restless" || player.shapeshiftUsed) return false;
	const unit = keptUnit(match, seat);
	return Boolean(unit) && canChangeShape(unit);
}

// The swap part of the move: with cards in the hand AND in the deck, the move must say which hand card goes
// ({ type: "shapeshift", seat, uid }). With an empty hand or an empty deck there's nothing to swap: no uid.
export function shapeshiftSwapOk(player, uid) {
	const canSwap = player.hand.length > 0 && player.deck.length > 0;
	return canSwap ? player.hand.some((c) => c.uid === uid) : uid == null;
}

// Carries out the shapeshift (game.js has checked it): the unit changes shape, then the swap. The new card is a
// random one from the deck; the hand card goes back into the deck at a random spot after it, so it can't come
// straight back (like the redraw).
export function shapeshift(match, action) {
	const player = match[action.seat];
	const unit = keptUnit(match, action.seat);
	player.shapeshiftUsed = true;
	if (unit.ability === "shapeshift" && CARDS[unit.transformsInto]) {
		ABILITIES.shapeshift.activate(match, unit, unit.row); // its true form (the Desert Stranger: the Ghoul Unveiled)
	} else {
		const others = unit.images.filter((image) => image !== unit.image);
		if (others.length > 0) unit.image = others[randomInt(match, others.length)];
	}
	if (action.uid != null) {
		const card = player.hand.find((c) => c.uid === action.uid);
		player.hand.splice(player.hand.indexOf(card), 1);
		const [fresh] = player.deck.splice(randomInt(match, player.deck.length), 1);
		player.hand.push(fresh);
		returnToDeck(player.deck, card, match);
	}
}
