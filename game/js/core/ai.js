// THE AI: picks the next move for its seat. It returns a move object, like a click would, and the move goes
// through applyAction like every other move, so the AI can't break the rules.
// It tries every card it could play on a COPY of the match, to see how much each one would change the score.
// Then it follows a few simple rules (in choosePlay, in order).
// Data and logic only, no HTML, like everything in core/.
import { ROWS } from "./cards.js";
import { ABILITIES, other } from "./abilities.js";
import { applyAction, isAllowed, totalScore } from "./game.js";

// The move for `seat` right now, or null when it has nothing to do.
export function chooseMove(match, seat) {
	if (match.phase === "redraw") return chooseRedraw(match, seat);
	if (match.phase === "play" && match.turn === seat) return choosePlay(match, seat);
	return null;
}

// Redraw: swap the weakest plain unit (no ability) under 5 power, up to 2 times. Then keep the hand.
// Nothing left in the deck to draw: keep the hand.
function chooseRedraw(match, seat) {
	const player = match[seat];
	if (player.redrawsLeft === 0) return null;
	if (player.deck.length === 0) return { type: "keepHand", seat: seat };
	const weak = player.hand.filter((c) => c.type === "unit" && !c.ability && c.power < 5);
	weak.sort((a, b) => a.power - b.power);
	if (weak.length > 0) return { type: "redraw", seat: seat, uid: weak[0].uid };
	return { type: "keepHand", seat: seat };
}

function choosePlay(match, seat) {
	const pass = { type: "pass", seat: seat };
	const lead = leadOf(match, seat);
	const options = everyPlay(match, seat);
	if (options.length === 0) return pass;
	const weakestFirst = (a, b) => a.gain - b.gain;

	// 1. The opponent has passed and we're ahead: pass, and keep the cards for the next round.
	// 2. The opponent has passed and we're not ahead: play the weakest card that wins the round. If no single card
	//    does, play the strongest, unless even all our units together can't catch up: then pass and save them.
	if (match[other(seat)].passed) {
		if (lead > 0) return pass;
		const winning = options.filter((o) => lead + o.gain > 0).sort(weakestFirst);
		if (winning.length > 0) return winning[0].move;
		if (lead + unitPower(match[seat].hand) <= 0) return pass;
		return strongest(options).move;
	}

	// 3. A spy, while there are cards left to draw: 2 extra cards are worth more than a few points.
	const spy = options.find((o) => isSpy(o.card));
	if (spy && match[seat].deck.length > 0) return spy.move;

	// 4. A special card (a horn, weather) that changes the score by 8 or more.
	const specials = options.filter((o) => o.card.type === "special");
	if (specials.length > 0 && strongest(specials).gain >= 8) return strongest(specials).move;

	// 5. Otherwise the weakest unit: the strong ones are saved for when they count.
	const units = options.filter((o) => o.card.type === "unit" && !isSpy(o.card)).sort(weakestFirst);
	if (units.length > 0) return units[0].move;

	// Only specials and spies left: play the best one, unless it would only hurt (weather on our own strong row).
	const best = strongest(options);
	return best.gain > 0 ? best.move : pass;
}

// Every card the AI could play now (a horn once per free row), each with its gain: how much the move would
// change the lead. It's tried out on a copy of the match (structuredClone), so the real match doesn't change.
function everyPlay(match, seat) {
	const lead = leadOf(match, seat);
	const options = [];
	for (const card of match[seat].hand) {
		const ability = ABILITIES[card.ability];
		const rows = ability && ability.chooseRow ? ROWS : [undefined];
		for (const row of rows) {
			const move = { type: "play", seat: seat, uid: card.uid };
			if (row) move.row = row;
			if (!isAllowed(match, move)) continue;
			const copy = structuredClone(match);
			applyAction(copy, move);
			options.push({ move: move, card: card, gain: leadOf(copy, seat) - lead });
		}
	}
	return options;
}

// How far ahead `seat` is: its total minus the opponent's (negative when behind).
function leadOf(match, seat) {
	return totalScore(match, seat) - totalScore(match, other(seat));
}

function strongest(options) {
	return options.reduce((best, o) => (o.gain > best.gain ? o : best));
}

function isSpy(card) {
	const ability = ABILITIES[card.ability];
	return Boolean(ability && ability.goesToOpponent);
}

// The power of the units in a hand, spies left out (they count for the opponent).
function unitPower(hand) {
	let sum = 0;
	for (const card of hand) {
		if (card.type === "unit" && !isSpy(card)) sum += card.power;
	}
	return sum;
}
