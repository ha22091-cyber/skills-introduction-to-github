// THE ENGINE: every move in a match is an action object, like { type: "play", seat: "p1", uid: 17 }, and
// applyAction is the one function that carries it out. Your clicks, the AI and (later) the other player online
// all send their moves here, so the rules live in one place (docs/rules.md, sections 4-7).
// Data and logic only, no HTML, like everything in core/.
//
// SEATS: the two players are "p1" and "p2", so a move means the same thing on both computers online.
// Which seat sits at the bottom of the screen ("me") is the screen's business (js/ui/), not the engine's.
//
// A match goes through these phases (match.phase):
//   "coin"      the hands are still empty. p1 calls heads or tails; whoever wins the toss goes first in round 1.
//               Then each player gets 10 cards from their deck
//   "redraw"    each player may swap up to 2 cards of their starting hand
//   "play"      turns: on your turn you play one card or pass. When both have passed, the round ends
//   "roundEnd"  the round's result is in match.rounds. The cards stay on the board until "nextRound"
//   "matchEnd"  someone has no lives left, or gave up. match.winner: "p1", "p2", or null for a draw
//
// The moves:
//   { type: "coin", seat: "p1", call: "heads" }   or "tails"
//   { type: "redraw", seat, uid }       swaps that card for the top card of the deck
//   { type: "keepHand", seat }          done redrawing
//   { type: "play", seat, uid, row }    row: only for the horn (the row the player chose)
//   { type: "play", seat, uid, target } target: only for the decoy (the uid of the unit on your row it swaps with)
//   { type: "play", seat, uid, row }    also for Agile (which of its rows) and Transformation (which row it acts on)
//   { type: "play", seat, uid, target } also for Possessed and the Old Man: a unit on the opponent's side. Without a
//                                       target they take the strongest one by themselves
//   { type: "play", seat, uid, wish, sacrifice }  only for the Genie: wish = a wish id (WISHES in abilities.js),
//                                       sacrifice = the uids of the units on your rows that pay for it
//   { type: "choose", seat, uid }       picks a card when an ability asks for one (Resurrection: a unit in your
//                                       discard pile). match.choice says who must choose, and from which cards.
//                                       Until then nobody can play or pass: the turn waits.
//                                       Also the Code of Hammurabi (Mesopotamia's perk): one of the top 3 cards
//                                       of the deck, before a round's first turn (core/perks.js)
//   { type: "shapeshift", seat, uid }   MONSTERS' PERK (2026-11-29, core/perks.js), once per match: the unit that
//                                       stayed from the last round changes shape, and the hand card `uid` is
//                                       swapped for a random card of the deck (no uid when the hand or the deck
//                                       is empty). A free action: it does NOT end the turn
//   { type: "pass", seat }
//   { type: "giveUp", seat }            loses the match right away
//   { type: "timeout", seat }           ONLINE (2026-11-25): seat wins, because the other player took too long to
//                                       move. Only allowed while the match waits for the OTHER player (waitingFor).
//                                       The engine never looks at the clock: the screen decides when time is up
//                                       (ui/match-flow.js, the turn timer) and sends this move
//   { type: "nextRound" }               clears the board and starts the next round. No seat: the screen sends it
//                                       once it has shown the round's result
//
// GAME MASTER MOVES (2026-11-21): only for a seat marked as a Game Master when the match was made (match.gm, from
// the account's role in Firebase), only on his own turn. Taking or adding a card does NOT end his turn.
//   { type: "gm", seat, op: "take", from: "p1"|"p2", uid }   a card from that player's DECK goes into his hand
//   { type: "gm", seat, op: "spawn", id }                     a new copy of any card in cards.js (not a leader) into his hand
//   { type: "gm", seat, op: "round", winner: "p1"|"p2" }      the round ends now, won by that seat (lives as usual)
//   { type: "gm", seat, op: "life" }                          he gets back one lost life
//   { type: "gm", seat, op: "end" }                           the match ends now: he wins
// They're moves like any other, so online both computers can carry them out the same way (each one checks, from
// Firebase, that the other player really is a Game Master before marking his seat).
import { ROWS, CARDS } from "./cards.js";
import { ABILITIES, WISHES, other, powerOf, weatherOn, comeIntoPlay, toDiscard, startOfTurn, isRidden, weakestUnits, sleepers, isTargetableUnit, choicePile } from "./abilities.js";
import { createCard } from "./create-card.js";
import { buildDeck, checkDeck, shuffle, draw, returnToDeck } from "./deck.js";
import { newSeed, random } from "./random.js";
import {
	tieWinner, pickUnitsToKeep, settleKeptUnits, roundEndDraws, hammurabiChoice, keepChosenCard,
	canShapeshift, shapeshiftSwapOk, shapeshift,
} from "./perks.js";

export const SEATS = ["p1", "p2"];
const HAND_SIZE = 10;
const REDRAWS = 2;
const LIVES = 2;

// A new match, waiting for the coin toss. players: { p1: { name, deck, gm }, p2: { name, deck, gm } }, deck = a deck
// list, gm = true for a Game Master (left out: a normal player).
// seed: where the match's random numbers start (random.js). Leave it out for a new random one; online, both
// computers pass the same seed, so they shuffle the same way.
export function newMatch(players, seed = newSeed()) {
	const match = {
		seed: seed, // moves on with every random number the match uses
		nextUid: 1, // the uid the next card made for this match gets (create-card.js)
		p1: null, // the players come next: building their decks already uses the seed
		p2: null,
		weather: [], // weather cards in play (their effect: powerOf in abilities.js)
		choice: null, // set while a player must pick a card (Resurrection): { seat, ability, from, cards } (abilities.js)
		phase: "coin",
		coin: null, // how the coin landed: "heads" or "tails"
		firstPlayer: null, // the seat that won the coin toss
		round: 1,
		roundStarter: null, // the seat that started the current round
		turn: null, // whose turn it is, in the "play" phase
		rounds: [], // every finished round: { p1: score, p2: score, winner: a seat, or null for a tie } (+ perk: "hammurabi")
		perkNotes: [], // what the faction perks did at the last change of round, for the screen (core/perks.js)
		winner: null,
		gaveUp: null, // the seat that gave up, if one did
		timedOut: null, // online: the seat that ran out of time, if one did (the "timeout" move)
		gm: { p1: Boolean(players.p1.gm), p2: Boolean(players.p2.gm) }, // which seats are Game Masters
	};
	match.p1 = newPlayer(match, "p1", players.p1.name, players.p1.deck);
	match.p2 = newPlayer(match, "p2", players.p2.name, players.p2.deck);
	return match;
}

function newPlayer(match, seat, name, deckList) {
	// A deck that breaks the deck rules (deck.js) can't start a match. The message shows in the Console (F12).
	const problems = checkDeck(deckList);
	if (problems.length > 0) throw new Error(`${name}'s deck "${deckList.name}": ${problems.join("; ")}`);

	const player = {
		name: name,
		deckName: deckList.name,
		faction: deckList.faction || "neutral", // a faction id (factions.js): the screen colors this player's banners and card backs with it
		deck: buildDeck(deckList, match),
		hand: [],
		rows: { close: [], ranged: [], siege: [] },
		horns: { close: null, ranged: null, siege: null }, // the horn in the slot beside each row, or null
		embers: { close: null, ranged: null, siege: null }, // Scorching Embers on each row: { turns, by }, or null
		discard: [],
		leader: createCard(match, deckList.leader),
		leaderReady: true, // the crown stays lit until the leader's ability is used once per match
		seenCards: [], // uids of single cards in the opponent's hand this player has been shown (Reveal, the wish for sight)
		lives: LIVES,
		passed: false,
		redrawsLeft: REDRAWS, // 0 once the player is done redrawing
		kept: null, // Monsters' perk: the uid of the unit that stayed on the board from the last round (core/perks.js)
		shapeshiftUsed: false, // Monsters' perk: the once-per-match shapeshift has been used
	};
	// Every card remembers whose deck it came from, so a weather card goes back to the right discard pile.
	for (const card of player.deck) card.owner = seat;
	shuffle(player.deck, match);
	return player; // the hand stays empty until the coin toss: then the cards are dealt
}

// Is this move allowed right now? applyAction asks before doing anything. The screen asks too: which places
// to light up, and whether the Pass button can be pressed. (Online, the other player's moves get the same check.)
export function isAllowed(match, action) {
	const player = match[action.seat];
	if (!player && action.type !== "nextRound") return false; // every move except nextRound needs a seat
	switch (action.type) {
		case "coin":
			return match.phase === "coin" && action.seat === "p1" && (action.call === "heads" || action.call === "tails");
		case "redraw":
			// A redraw also needs a card left in the deck to draw (otherwise the hand would lose a card).
			return (
				match.phase === "redraw" &&
				player.redrawsLeft > 0 &&
				player.deck.length > 0 &&
				Boolean(findInHand(player, action.uid))
			);
		case "keepHand":
			return match.phase === "redraw" && player.redrawsLeft > 0;
		// While a card must be chosen (match.choice), nobody can play or pass: only the choice can be made.
		case "play":
			return match.phase === "play" && !match.choice && match.turn === action.seat && canPlayCard(match, player, action);
		case "leader":
			return match.phase === "play" && !match.choice && match.turn === action.seat && canUseLeader(match, player, action);
		case "pass":
			return match.phase === "play" && !match.choice && match.turn === action.seat;
		case "shapeshift":
			return (
				match.phase === "play" &&
				!match.choice &&
				match.turn === action.seat &&
				canShapeshift(match, action.seat) &&
				shapeshiftSwapOk(player, action.uid)
			);
		case "choose":
			// Only the player who was asked, and only one of the cards on offer.
			return (
				match.phase === "play" &&
				Boolean(match.choice) &&
				match.choice.seat === action.seat &&
				match.choice.cards.includes(action.uid)
			);
		case "giveUp":
			return match.phase !== "matchEnd";
		case "timeout": {
			// The match must be waiting for the other player, and not for you too (both still redrawing: nobody wins).
			const waiting = waitingFor(match);
			return waiting.includes(other(action.seat)) && !waiting.includes(action.seat);
		}
		case "nextRound":
			return match.phase === "roundEnd";
		case "gm":
			return gmAllowed(match, action);
	}
	console.error("The engine doesn't know this move:", action);
	return false;
}

// A Game Master move: only his seat, only on his turn (and not while a card must be chosen), and each kind has its
// own check (a card that's really in that deck, a card id that exists, a life to give back...).
function gmAllowed(match, action) {
	const player = match[action.seat];
	if (!match.gm || !match.gm[action.seat]) return false;
	if (match.phase !== "play" || match.choice || match.turn !== action.seat) return false;
	switch (action.op) {
		case "take":
			return SEATS.includes(action.from) && match[action.from].deck.some((c) => c.uid === action.uid);
		case "spawn":
			return Boolean(CARDS[action.id]) && CARDS[action.id].type !== "leader";
		case "round":
			return SEATS.includes(action.winner);
		case "life":
			return player.lives < LIVES;
		case "end":
			return true;
	}
	return false;
}

// Carries out a Game Master move (gmAllowed has checked it).
function gmMove(match, action) {
	const player = match[action.seat];
	switch (action.op) {
		case "take": {
			const deck = match[action.from].deck;
			const card = deck.find((c) => c.uid === action.uid);
			deck.splice(deck.indexOf(card), 1);
			card.owner = action.seat; // his now: a weather card goes back to HIS discard pile
			player.hand.push(card);
			break;
		}
		case "spawn": {
			const card = createCard(match, action.id);
			card.owner = action.seat;
			player.hand.push(card);
			break;
		}
		case "round":
			endRound(match, action.winner);
			break;
		case "life":
			player.lives++;
			break;
		case "end":
			endMatch(match, action.seat);
			break;
	}
}

// Carries out a move if it's allowed, and returns true. A move that isn't allowed changes nothing: false.
export function applyAction(match, action) {
	if (!isAllowed(match, action)) return false;
	const player = match[action.seat];
	switch (action.type) {
		case "coin":
			match.coin = random(match) < 0.5 ? "heads" : "tails";
			match.firstPlayer = action.call === match.coin ? action.seat : other(action.seat);
			// The deal: each player gets the top 10 cards of their deck.
			for (const seat of SEATS) draw(match[seat].deck, match[seat].hand, HAND_SIZE);
			match.phase = "redraw";
			break;
		case "redraw":
			redraw(match, player, action.uid);
			startWhenRedrawDone(match);
			break;
		case "keepHand":
			player.redrawsLeft = 0;
			startWhenRedrawDone(match);
			break;
		case "play":
			playCard(match, action);
			// A card that asks for a choice (Resurrection) keeps the turn until the choice is made.
			if (!match.choice) giveTurn(match, other(action.seat));
			break;
		case "leader":
			useLeader(match, action);
			if (!match.choice) giveTurn(match, other(action.seat));
			break;
		case "choose": {
			const perk = match.choice.perk;
			chooseCard(match, action);
			// The Code of Hammurabi's choice comes before the round's first turn: now the round starts.
			if (perk) startRound(match, match.roundStarter);
			// The chosen card may ask for a choice of its own (a Resurrection brought back by a Resurrection).
			else if (!match.choice) giveTurn(match, other(action.seat));
			break;
		}
		case "shapeshift":
			shapeshift(match, action); // a free action: the turn stays
			break;
		case "pass":
			player.passed = true;
			giveTurn(match, other(action.seat));
			break;
		case "giveUp":
			match.gaveUp = action.seat;
			endMatch(match, other(action.seat));
			break;
		case "timeout":
			match.timedOut = other(action.seat);
			endMatch(match, action.seat);
			break;
		case "nextRound":
			nextRound(match);
			break;
		case "gm":
			gmMove(match, action);
			break;
	}
	return true;
}

// A row's score: the power each of its cards counts with right now (weather, buffs, the horn), added up.
export function rowScore(match, seat, row) {
	let sum = 0;
	for (const card of match[seat].rows[row]) sum += powerOf(match, card, seat);
	return sum;
}

// A player's total: their three rows added up. The higher total wins the round.
export function totalScore(match, seat) {
	let total = 0;
	for (const row of ROWS) total += rowScore(match, seat, row);
	return total;
}

function findInHand(player, uid) {
	return player.hand.find((c) => c.uid === uid);
}

// Can this card be played from the player's hand? The horn needs one of their rows that has no horn yet, and
// weather needs a row that has no weather yet. Cards that pick something need a good pick.
function canPlayCard(match, player, action) {
	const card = findInHand(player, action.uid);
	if (!card) return false;
	const ability = ABILITIES[card.ability];
	if (ability && ability.chooseRow) {
		return ROWS.includes(action.row) && !player.horns[action.row];
	}
	// Agile picks one of its rows; Transformation picks any of the player's rows.
	if (ability && (ability.rows || ability.targetsOwnRow)) {
		return (ability.rows || ROWS).includes(action.row);
	}
	if (ability && ability.weatherRow) {
		return !weatherOn(match, ability.weatherRow);
	}
	// The decoy: a unit on their own rows, but not one the Old Man rides.
	if (ability && ability.targetsOwnUnit) {
		const target = findOnRows(player, action.target);
		return Boolean(target) && !isRidden(match, target);
	}
	// Possessed, the Old Man: no pick is fine (it takes the strongest by itself); a pick must be a unit on the
	// opponent's allowed rows, that the ability may pick (the Old Man: not one he already rode).
	if (ability && ability.targetsEnemyUnit) {
		if (action.target === undefined) return true;
		const target = enemyTarget(match, action, ability);
		return Boolean(target) && (!ability.canTarget || ability.canTarget(card, target));
	}
	if (ability && ability.needsWish) {
		return Boolean(wishOf(match, action));
	}
	// Tablet of Destinies: the pick must be one of your cards waiting to be activated.
	if (ability && ability.targetsSleeper) {
		return sleepers(match, action.seat).some((c) => c.uid === action.target);
	}
	// Lured Away (Majnoon): only with a unit on the opponent's side to lure; a pick must be one of the weakest.
	if (ability && ability.luresWeakest) {
		const weakest = weakestUnits(match, other(action.seat));
		if (weakest.length === 0) return false;
		return action.target === undefined || weakest.some((c) => c.uid === action.target);
	}
	return true;
}

// The unit a move picks on the opponent's side (Possessed, the Old Man), on the rows the ability allows, or undefined.
function enemyTarget(match, action, ability) {
	const rows = ability.enemyRows || ROWS;
	for (const row of rows) {
		const card = match[other(action.seat)].rows[row].find((c) => c.uid === action.target && isTargetableUnit(c));
		if (card) return card;
	}
}

// The Genie's wish in a move, checked: { id, sacrifice: the unit cards that pay for it }, or null when the move
// doesn't say a wish that exists, or the sacrifice isn't units from the player's own rows (each one once), or
// their power doesn't reach the wish's cost. The power that counts is what each card shows on the board now.
function wishOf(match, action) {
	const wish = WISHES[action.wish];
	if (!wish || !Array.isArray(action.sacrifice)) return null;
	if (new Set(action.sacrifice).size !== action.sacrifice.length) return null;
	const units = action.sacrifice.map((uid) => findOnRows(match[action.seat], uid));
	if (units.some((unit) => !unit)) return null;
	let paid = 0;
	for (const unit of units) paid += powerOf(match, unit, action.seat);
	return paid >= wish.cost ? { id: action.wish, sacrifice: units } : null;
}

// A unit on one of the player's own rows (a spy the opponent put there counts too), or undefined.
// Decoys and legendary units can't be picked by Decoy or sacrificed for a wish.
function findOnRows(player, uid) {
	for (const row of ROWS) {
		const card = player.rows[row].find((c) => c.uid === uid && isTargetableUnit(c));
		if (card) return card;
	}
}

function canUseLeader(match, player, action) {
	if (!player.leaderReady || !player.leader) return false;
	const ability = ABILITIES[player.leader.ability];
	if (!ability) return false;
	if (ability.modes) {
		if (!ability.modes[action.mode] || !ROWS.includes(action.row)) return false;
		if (action.mode === "spread") return match[other(action.seat)].rows[action.row].some(isTargetableUnit);
	}
	return true;
}

function useLeader(match, action) {
	const player = match[action.seat];
	player.leaderReady = false;
	comeIntoPlay(match, player.leader, action.seat, action.row, undefined, undefined, action.mode);
}

function playCard(match, action) {
	const player = match[action.seat];
	const card = findInHand(player, action.uid);
	const ability = ABILITIES[card.ability];

	player.hand.splice(player.hand.indexOf(card), 1);
	let target;
	if (ability && ability.targetsOwnUnit) target = findOnRows(player, action.target);
	if (ability && ability.targetsEnemyUnit) target = enemyTarget(match, action, ability);
	if (ability && ability.luresWeakest) target = weakestUnits(match, other(action.seat)).find((c) => c.uid === action.target);
	if (ability && ability.targetsSleeper) target = sleepers(match, action.seat).find((c) => c.uid === action.target);
	const wish = ability && ability.needsWish ? wishOf(match, action) : undefined;
	// The card goes on its row and its ability happens (abilities.js).
	comeIntoPlay(match, card, action.seat, action.row, target, wish);
}

// The player picks the card an ability asked for (match.choice). The choice is emptied first: the chosen
// card's own ability may ask for a new one.
function chooseCard(match, action) {
	const choice = match.choice;
	match.choice = null;
	const chosen = choicePile(match, choice).find((c) => c.uid === action.uid);
	// A faction perk's choice (the Code of Hammurabi) isn't a card's ability: core/perks.js.
	if (choice.perk) keepChosenCard(match, choice, chosen);
	else ABILITIES[choice.ability].onChoose(match, chosen, action.seat);
}

// The new card comes off the top of the deck first, then the old one goes back in at a random spot,
// so you never get the same card straight back.
function redraw(match, player, uid) {
	const card = findInHand(player, uid);
	player.hand.splice(player.hand.indexOf(card), 1);
	draw(player.deck, player.hand);
	returnToDeck(player.deck, card, match);
	player.redrawsLeft--;
}

// When both players are done redrawing, round 1 starts with the winner of the coin toss.
function startWhenRedrawDone(match) {
	if (match.p1.redrawsLeft === 0 && match.p2.redrawsLeft === 0) startRound(match, match.firstPlayer);
}

function startRound(match, starter) {
	match.phase = "play";
	match.roundStarter = starter;
	giveTurn(match, starter);
}

// Gives the turn to `seat`. If that player has passed, the other one plays on alone.
// A player with no cards left passes by themselves. When both have passed, the round ends.
function giveTurn(match, seat) {
	if (match[seat].passed) seat = other(seat);
	const player = match[seat];
	if (player.hand.length === 0) player.passed = true;
	if (match.p1.passed && match.p2.passed) return endRound(match);
	if (player.passed) return giveTurn(match, other(seat));
	match.turn = seat;
	startOfTurn(match, seat); // cards that act at the start of a turn (the Old Man squeezes): abilities.js
}

// Both have passed: the higher total wins the round. The loser loses a life; on a tie, both do, unless one of
// them is Old Mesopotamia: the Code of Hammurabi gives them the tie (core/perks.js). The round's entry then says
// perk: "hammurabi", so the screen can tell why, and the next round starts with their look at the deck.
// forcedWinner: a Game Master ended the round, won by this seat whatever the scores (the scores are still recorded).
function endRound(match, forcedWinner) {
	const p1 = totalScore(match, "p1");
	const p2 = totalScore(match, "p2");
	let winner = null;
	let perk = null;
	if (p1 > p2) winner = "p1";
	if (p2 > p1) winner = "p2";
	if (!winner && !forcedWinner) {
		winner = tieWinner(match);
		if (winner) perk = "hammurabi";
	}
	if (forcedWinner) winner = forcedWinner;
	const result = { p1: p1, p2: p2, winner: winner };
	if (perk) result.perk = perk;
	match.rounds.push(result);
	for (const seat of SEATS) {
		if (seat !== winner) match[seat].lives--;
	}
	match.turn = null;
	match.phase = "roundEnd";

	// Out of lives: the match is over. Both at once (a tie in the last round): a draw.
	const p1Out = match.p1.lives === 0;
	const p2Out = match.p2.lives === 0;
	if (p1Out && p2Out) endMatch(match, null);
	else if (p1Out) endMatch(match, "p2");
	else if (p2Out) endMatch(match, "p1");
}

// Whose move the match is waiting for right now: a list of seats (both, while both are still redrawing; empty at the
// end of a round or of the match). The coin: the host (p1) calls it. A card to choose: only the chooser.
export function waitingFor(match) {
	if (match.phase === "coin") return ["p1"];
	if (match.phase === "redraw") return SEATS.filter((seat) => match[seat].redrawsLeft > 0);
	if (match.phase === "play") return [match.choice ? match.choice.seat : match.turn];
	return [];
}

function endMatch(match, winner) {
	match.phase = "matchEnd";
	match.winner = winner;
	match.turn = null;
	match.choice = null; // someone gave up while a card was being chosen: nothing left to choose
}

// After the screen has shown the round's result: every card on a row (and every horn) goes to the discard pile on
// that side, weather to the discard pile of whoever played it. No new cards are drawn, except by a perk.
// The round's winner starts the next round; after a tie, whoever didn't start the last one.
// THE PERKS (core/perks.js) happen here, in this order: a Monsters player's random unit stays on the board, then
// the Arabs' and Scheherazade's cards are drawn, then the Code of Hammurabi's look at the deck (a choice that comes
// before the round's first turn). What they did is in match.perkNotes, for the screen's banners.
function nextRound(match) {
	const last = match.rounds[match.rounds.length - 1];
	const kept = pickUnitsToKeep(match); // the Monsters' unit that stays, per seat
	for (const seat of SEATS) {
		const player = match[seat];
		// Every row is emptied first, then its cards go to the discard pile one by one (toDiscard, abilities.js).
		// In that order, a card an Avenger calls lands on an empty row and stays for the next round.
		const stays = kept[seat];
		const leaving = ROWS.flatMap((row) => player.rows[row]).filter((c) => c !== stays);
		for (const row of ROWS) player.rows[row] = [];
		if (stays) player.rows[stays.row].push(stays);
		for (const card of leaving) toDiscard(match, card, seat);
		for (const row of ROWS) {
			if (player.horns[row]) player.discard.push(player.horns[row]);
			player.horns[row] = null;
			player.embers[row] = null;
		}
		player.passed = false;
	}
	for (const card of match.weather) match[card.owner].discard.push(card);
	match.weather = [];
	match.perkNotes = [...settleKeptUnits(match, kept), ...roundEndDraws(match, last)];

	match.round++;
	const starter = last.winner || other(match.roundStarter);
	const choice = hammurabiChoice(match, last);
	if (choice) {
		// The round is on, but its first turn waits for the choice (the "choose" move starts it, see applyAction).
		match.phase = "play";
		match.turn = null;
		match.roundStarter = starter;
		match.choice = choice;
	} else {
		startRound(match, starter);
	}
}
