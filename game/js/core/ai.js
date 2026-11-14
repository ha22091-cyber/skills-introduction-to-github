// THE AI: picks the next move for its seat. It returns a move object, like a click would, and the move goes
// through applyAction like every other move, so the AI can't break the rules.
//
// HOW IT THINKS, in three steps:
//   1. LOOK   (situation)   who's ahead, who has passed, can it afford to lose this round?
//   2. TRY    (everyPlay)   it plays every card it could on a COPY of the match, to see what each one does to
//                           the score. So it understands any ability that changes the score, without being told
//   3. DECIDE (choosePlay)  a short list of rules, in order: when to pass, what to play
//
// TWO PLACES TO CHANGE IT, both just below:
//   AI_SETTINGS   its numbers: how big a lead before it passes, when it lets a round go, ...
//   PLANS         one line per ability, for what the score DOESN'T show (a spy's 2 new cards), or for a card
//                 worth holding back (the horn). A NEW ABILITY GETS ITS LINE THERE: see the comment above it
// The full story, with examples: docs/ai.md
// Data and logic only, no HTML, like everything in core/.
import { ROWS } from "./cards.js";
import { ABILITIES, WISHES, other, powerOf } from "./abilities.js";
import { applyAction, isAllowed, totalScore } from "./game.js";

// THE AI'S NUMBERS. Change them to make it bolder or more careful. All of them are in points (card power),
// except giveUpCards, which counts cards.
export const AI_SETTINGS = {
	cardWorth: 5, // what one extra card in its hand is worth to it (a spy brings 2)
	holdUntil: 8, // a card it holds back (PLANS: hold) is played once it changes the score by this much
	passLead: 12, // ahead by this much, with a life to spare: it passes and keeps its cards for later
	giveUpCards: 3, // catching up would take this many cards, with a life to spare: it lets the round go
	rescuePower: 5, // before it passes, its decoy takes back a unit at least this strong
	redrawBelow: 5, // at the start of the match, it swaps plain units weaker than this
};

// WHAT THE AI KNOWS ABOUT EACH ABILITY, beyond the score.
// An ability that only changes the score (Summon, Buff) needs NO line: trying the card out shows what it does.
// A line can say two things:
//   extra(now, option)   points to count on top of what the move does to the score, for what the score can't
//                        show: cards drawn, something learned. A move with extra points is played early.
//                          now     the situation (see `situation` below): now.lead, now.deckLeft, ...
//                          option  the move being weighed: option.card (the card played), option.target (the
//                                  card it's aimed at, for the decoy), option.gain (what it does to the score)
//   hold: true           a card that's stronger the longer it waits (a horn doubles more units later). The AI
//                        keeps it until it changes the score by AI_SETTINGS.holdUntil, or nothing else is left.
//
// ADDING AN ABILITY (after writing it in abilities.js). Ask what it does:
//   it only changes powers or the score?        nothing to do here
//   it brings cards, or tells you something?    extra: () => how many points that's worth
//   it's stronger later in the round?           hold: true
// If playing it needs a choice (a row, like the horn; a target, like the decoy), everyPlay must also try each
// choice: see the two lines about `rows` and `targets` there.
const PLANS = {
	// Two new cards, for a few points given to the opponent. Only as many as the deck still has.
	spy: { extra: (now) => Math.min(2, now.deckLeft) * AI_SETTINGS.cardWorth },
	// One card off the top of the opponent's deck.
	steal: { extra: (now) => (now.theirDeckLeft > 0 ? AI_SETTINGS.cardWorth : 0) },
	// Seeing their hand: worth a little, once. (With it, the AI knows when its lead is safe: rule B1.)
	reveal: { extra: (now) => (now.seesTheirHand ? 0 : 1) },
	// On the opponent's spy lying on our side: it comes to our hand, and next turn we play it back onto their
	// side for 2 cards. (Its power then counts for them, so that's taken off.) Any other use: see lastTouch.
	decoy: {
		extra: (now, option) =>
			isSpy(option.target) && now.deckLeft > 0 ? 2 * AI_SETTINGS.cardWorth - option.target.power : 0,
	},
	horn: { hold: true },
	sunstroke: { hold: true },
	sandstorm: { hold: true },
	rain: { hold: true },
	// Worth more once there's a good unit in the discard pile to bring back. (What comes back shows in the score:
	// the AI also tries out the choice, see tryOut.)
	resurrection: { hold: true },
	// The Genie: what the wish brings besides points. (The cost, the units sacrificed, shows in the score.)
	wish: {
		hold: true,
		extra: (now, option) => {
			if (option.move.wish === "steal") return now.theirDeckLeft > 0 ? AI_SETTINGS.cardWorth : 0;
			if (option.move.wish === "sight") return now.seesTheirHand ? 0 : 1;
			return 0;
		},
	},
	// summon, buff, bond: no line. The score shows everything they do.
};

// The move for `seat` right now, or null when it has nothing to do.
export function chooseMove(match, seat) {
	if (match.phase === "redraw") return chooseRedraw(match, seat);
	// A card to choose first (Resurrection): that comes before anything else.
	if (match.phase === "play" && match.choice) {
		return match.choice.seat === seat ? bestChoice(match, seat, situation(match, seat)).move : null;
	}
	if (match.phase === "play" && match.turn === seat) return choosePlay(match, seat);
	return null;
}

// Redraw: swap the weakest plain unit (no ability) under AI_SETTINGS.redrawBelow, up to 2 times. Then keep the
// hand. Nothing left in the deck to draw: keep the hand.
function chooseRedraw(match, seat) {
	const player = match[seat];
	if (player.redrawsLeft === 0) return null;
	if (player.deck.length === 0) return { type: "keepHand", seat: seat };
	const weak = player.hand.filter((c) => c.type === "unit" && !c.ability && c.power < AI_SETTINGS.redrawBelow);
	weak.sort((a, b) => a.power - b.power);
	if (weak.length > 0) return { type: "redraw", seat: seat, uid: weak[0].uid };
	return { type: "keepHand", seat: seat };
}

// ---------- 1. Look ----------

// What the AI looks at before it decides. Everything here is something a player at the table could know.
function situation(match, seat) {
	const me = match[seat];
	const them = match[other(seat)];
	return {
		lead: leadOf(match, seat), // how far ahead it is (negative: behind)
		theyPassed: them.passed,
		lifeToSpare: me.lives > 1, // it can lose this round and still play on
		theyHaveLifeToSpare: them.lives > 1,
		deckLeft: me.deck.length,
		theirDeckLeft: them.deck.length,
		seesTheirHand: me.seesOpponentHand, // after a Reveal, until the round ends
		// The most the opponent could still add this round. Only known after a Reveal: otherwise null, the AI
		// doesn't peek.
		theirReach: me.seesOpponentHand ? reachOf(them.hand) : null,
	};
}

// The most a hand could still add to its owner's score this round: its units' power, and 4 more for each unit
// with an ability (a buff lifts the others). A special card in it (a horn, weather) could turn the whole board:
// then there's no telling, Infinity.
function reachOf(hand) {
	let sum = 0;
	for (const card of hand) {
		if (card.type !== "unit") return Infinity;
		if (isSpy(card)) continue; // a spy would count for us
		sum += card.power + (card.ability ? 4 : 0);
	}
	return sum;
}

// How far ahead `seat` is: its total minus the opponent's (negative when behind).
function leadOf(match, seat) {
	return totalScore(match, seat) - totalScore(match, other(seat));
}

// ---------- 2. Try ----------

// Every move the AI could make with a card now, as an option:
//   move    the move object, ready to send
//   card    the card it plays
//   target  the card it's aimed at (only the decoy)
//   gain    how much the move changes the lead, found by trying it on a copy of the match (structuredClone),
//           so the real match doesn't change
//   extra   points on top, from PLANS
//   hold    true for a card worth holding back, from PLANS
function everyPlay(match, seat, now) {
	const options = [];
	for (const card of match[seat].hand) {
		const ability = ABILITIES[card.ability];
		const plan = PLANS[card.ability] || {};
		// A card that needs a choice is tried once for each choice (isAllowed below skips the ones that can't be):
		// the horn on each row, the decoy on each card on our rows, the Genie with each wish.
		const rows = ability && ability.chooseRow ? ROWS : [undefined];
		const targets = ability && ability.targetsOwnUnit ? ROWS.flatMap((r) => match[seat].rows[r]) : [undefined];
		const wishes = ability && ability.needsWish ? Object.keys(WISHES) : [undefined];
		for (const row of rows) {
			for (const target of targets) {
				for (const wish of wishes) {
					const move = { type: "play", seat: seat, uid: card.uid };
					if (row) move.row = row;
					if (target) move.target = target.uid;
					if (wish) {
						move.wish = wish;
						move.sacrifice = cheapestSacrifice(match, seat, WISHES[wish].cost);
					}
					if (!isAllowed(match, move)) continue;
					const tried = tryOut(match, seat, move, now);
					const option = { move: move, card: card, target: target, gain: tried.gain, extra: tried.extra };
					if (plan.extra) option.extra += plan.extra(now, option);
					option.hold = Boolean(plan.hold);
					options.push(option);
				}
			}
		}
	}
	return options;
}

// Tries a move on a COPY of the match (structuredClone), so the real match doesn't change. Gives back
// { gain, extra }: how much it changes the lead, and the extra points of what follows from it.
// If the move leaves a card to choose (Resurrection), the best choice is made on the copy too, so the gain
// counts the card that comes back.
function tryOut(match, seat, move, now) {
	const copy = structuredClone(match);
	applyAction(copy, move);
	let extra = 0;
	while (copy.choice && copy.choice.seat === seat) {
		const pick = bestChoice(copy, seat, now);
		extra += pick.extra;
		applyAction(copy, pick.move);
	}
	return { gain: leadOf(copy, seat) - leadOf(match, seat), extra: extra };
}

// WHICH CARD TO CHOOSE when an ability asks for one (Resurrection: a unit in the discard pile). Each card on
// offer is tried out like a move, and the one worth the most wins: its points, plus what its own ability brings
// (PLANS: a spy that comes back draws 2 cards). Gives back { move, extra }.
function bestChoice(match, seat, now) {
	const pile = match[seat][match.choice.from];
	let top = null;
	for (const uid of match.choice.cards) {
		const card = pile.find((c) => c.uid === uid);
		const move = { type: "choose", seat: seat, uid: uid };
		const tried = tryOut(match, seat, move, now);
		const plan = PLANS[card.ability] || {};
		const extra = tried.extra + (plan.extra ? plan.extra(now, { move: move, card: card, gain: tried.gain }) : 0);
		if (!top || tried.gain + extra > top.worth) top = { move: move, extra: extra, worth: tried.gain + extra };
	}
	return top;
}

// THE CHEAPEST SACRIFICE for a wish: the uids of units on its own rows whose power (as shown on the board) adds
// up to `cost` or more, giving away as little as it can. Two ways are compared: one card that pays it alone
// (the weakest such card), or the weakest cards one after another until it's paid.
// When even all its units together can't pay, it gives back all of them: the engine then says no to the move.
function cheapestSacrifice(match, seat, cost) {
	const units = ROWS.flatMap((row) => match[seat].rows[row])
		.filter((c) => c.type === "unit")
		.map((c) => ({ uid: c.uid, power: powerOf(match, c, seat) }))
		.sort((a, b) => a.power - b.power);
	const several = [];
	let paid = 0;
	for (const unit of units) {
		if (paid >= cost) break;
		several.push(unit);
		paid += unit.power;
	}
	const alone = units.find((unit) => unit.power >= cost);
	const cheapest = alone && alone.power <= paid ? [alone] : several;
	return cheapest.map((unit) => unit.uid);
}

// ---------- 3. Decide ----------

function choosePlay(match, seat) {
	const pass = { type: "pass", seat: seat };
	const now = situation(match, seat);
	const options = everyPlay(match, seat, now);
	if (options.length === 0) return pass;
	const weakestFirst = (a, b) => a.gain - b.gain;

	// A. THE OPPONENT HAS PASSED: only this round's result matters now.
	if (now.theyPassed) {
		// A1. Ahead: the round is won. Pass (after a last touch, if there's one: see lastTouch).
		if (now.lead > 0) return lastTouch(options, now, 1, now.theyHaveLifeToSpare) || pass;
		// A2. One card wins it: the weakest one that does.
		const winning = options.filter((o) => now.lead + o.gain > 0).sort(weakestFirst);
		if (winning.length > 0) return winning[0].move;
		// A3. It would take several cards. Let the round go if it can't be done at all, or if it costs too many
		//     cards while there's a life to spare.
		const cards = cardsToCatchUp(options, now.lead);
		if (cards === Infinity || (now.lifeToSpare && cards >= AI_SETTINGS.giveUpCards)) {
			return lastTouch(options, now, -Infinity, now.lifeToSpare) || pass;
		}
		// A4. Otherwise chase them: the strongest card first.
		return strongest(options).move;
	}

	// B. THE OPPONENT IS STILL PLAYING.
	// B1. A lead they can't catch any more (it has seen their hand): pass, the round is won.
	if (now.theirReach !== null && now.lead > now.theirReach) {
		return lastTouch(options, now, now.theirReach + 1, now.theyHaveLifeToSpare) || pass;
	}
	// B2. Too far behind, with a life to spare: let the round go, and keep the cards for the next one.
	if (now.lifeToSpare && now.lead < 0 && cardsToCatchUp(options, now.lead) >= AI_SETTINGS.giveUpCards) {
		return lastTouch(options, now, -Infinity, true) || pass;
	}
	// B3. A comfortable lead, with a life to spare: pass. Now they must spend cards to take the round.
	if (now.lifeToSpare && now.lead >= AI_SETTINGS.passLead) {
		return lastTouch(options, now, AI_SETTINGS.passLead, true) || pass;
	}

	// B4. A move worth more than its points (PLANS: extra): a spy, a decoy on their spy, a first Reveal.
	const worth = (o) => o.gain + o.extra;
	const bonus = options.filter((o) => o.extra > 0 && worth(o) > 0);
	if (bonus.length > 0) return best(bonus, worth).move;

	// B5. A card it was holding back (PLANS: hold), once it changes the score enough.
	const held = options.filter((o) => o.hold && o.gain >= AI_SETTINGS.holdUntil);
	if (held.length > 0) return strongest(held).move;

	// B6. A unit: the weakest one that puts it ahead, or keeps it there. The strong ones are saved for when
	//     they're needed. If no unit can put it ahead, the strongest, to stay close.
	const units = options.filter((o) => o.card.type === "unit" && !o.hold && o.gain > 0).sort(weakestFirst);
	const enough = units.filter((o) => now.lead + o.gain > 0);
	if (enough.length > 0) return enough[0].move;
	if (units.length > 0) return units[units.length - 1].move;

	// B7. Only special cards and cards it was holding back are left: the best one, if it helps at all.
	//     Otherwise pass.
	const last = strongest(options);
	return last.gain > 0 ? last.move : pass;
}

// A LAST TOUCH BEFORE PASSING: one more move that costs nothing the AI still needs, for the round to come:
//   - a move that brings cards (a spy, a decoy on their spy)
//   - the decoy taking one of its strong units back off the board, to play it again next round
// keep: the lead it must still have after the move (1 = still ahead; -Infinity = the round is given up anyway).
// roundToCome: false when the match ends with this round, so there's nothing to prepare.
// Gives back the move, or null when there's no such move (then the AI just passes).
function lastTouch(options, now, keep, roundToCome) {
	if (!roundToCome) return null;
	const useful = options.filter((o) => now.lead + o.gain >= keep && touchWorth(o) > 0);
	return useful.length > 0 ? best(useful, touchWorth).move : null;
}

// What a last touch is worth: the cards it brings, or the power of the unit the decoy takes back.
function touchWorth(option) {
	if (option.extra >= AI_SETTINGS.cardWorth) return option.extra;
	const unit = option.target;
	if (unit && unit.type === "unit" && !isSpy(unit) && unit.power >= AI_SETTINGS.rescuePower) return unit.power;
	return 0;
}

// How many cards it would take to get ahead: each card's best move, the biggest first, added up until the lead
// turns positive. Infinity when even all of them aren't enough.
// (A rough count: it adds the gains up one by one, though cards can make each other stronger.)
function cardsToCatchUp(options, lead) {
	const bestOfCard = new Map(); // card uid -> the biggest gain among that card's moves
	for (const o of options) {
		if (o.gain > (bestOfCard.get(o.card.uid) || 0)) bestOfCard.set(o.card.uid, o.gain);
	}
	const gains = [...bestOfCard.values()].sort((a, b) => b - a);
	let count = 0;
	for (const gain of gains) {
		lead += gain;
		count++;
		if (lead > 0) return count;
	}
	return Infinity;
}

// The option with the biggest gain.
function strongest(options) {
	return best(options, (o) => o.gain);
}

// The option that `worth` gives the highest number.
function best(options, worth) {
	return options.reduce((top, o) => (worth(o) > worth(top) ? o : top));
}

function isSpy(card) {
	const ability = card && ABILITIES[card.ability];
	return Boolean(ability && ability.goesToOpponent);
}
