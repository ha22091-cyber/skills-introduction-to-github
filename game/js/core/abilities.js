// Every ability, by id: the name players see, what it does, and the code that makes it happen.
// The code only changes the match state (where cards are, who sees what); the board redraws itself after.
// DRAFT names and descriptions from your idea list in docs/rules.md: rename them to fit the theme.
//
// How the engine (core/game.js) uses these:
//   onPlay(match, card, seat, row, target)
//                                  when a card is played, or a leader uses its ability.
//                                  The engine has already taken the card out of the hand, and put a unit on its row
//                                  (a spy on the opponent's row). A special card is placed by its onPlay.
//                                  match = the whole match (core/game.js), seat = "p1" or "p2" (who played it),
//                                  row = the row the player chose (only for chooseRow: the horn)
//                                  target = the card on the board the player chose (only for targetsOwnUnit: the decoy)
//   onChoose(match, chosen, seat)  for abilities where the player picks a card first (Resurrection). onPlay sets
//                                  match.choice = { seat, ability, from, cards }:
//                                    seat     who must choose
//                                    ability  whose onChoose is called with the chosen card
//                                    from     the pile the cards are in: "discard" (it could be "deck", "hand")
//                                    cards    the uids that can be chosen
//                                  The turn waits. The player sends { type: "choose", seat, uid }, and the engine
//                                  empties match.choice and calls onChoose (core/game.js).
// Settings the engine and the board read:
//   goesToOpponent: true           the unit goes on the opponent's row (the spy)
//   chooseRow: true                the player picks one of their rows for it (the horn)
//   targetsOwnUnit: true           the player picks a unit on one of their rows (the decoy)
//   needsWish: true                the player picks a wish and the units that pay for it (the Genie)
//   weatherRow: "close"            the row a weather card hits
import { randomInt } from "./random.js";

export const ABILITIES = {
	// SUMMON (Gwent's Muster): the card calls every unit of its group (the `group` field in cards.js) out of your
	// hand and your deck, each onto its own row. One card played, the whole group on the board.
	// The cards it brings don't use their own ability: they were called, not played.
	summon: {
		name: "Summon",
		description: "Also plays every card with the same group from your hand and your deck.",
		onPlay(match, card, seat) {
			if (!card.group) return;
			const player = match[seat];
			for (const pile of [player.hand, player.deck]) {
				const related = pile.filter((c) => c.group === card.group && c.row);
				for (const c of related) move(c, pile, player.rows[c.row]);
			}
		},
	},

	// RESURRECTION (Gwent's Medic): you choose a unit in your discard pile, and it is played at once, as if from
	// your hand. So its own ability happens too: a spy goes to your opponent's side and draws you 2 cards, a
	// Summon card brings its group, and a Resurrection card lets you choose again.
	// Only units can come back (no special cards). A spy your opponent played on your side lies in YOUR discard
	// pile after the round, so you can bring it back and send it to their side.
	// With no unit in your discard pile, nothing happens: the card is just a unit on its row.
	// It's a move in two steps: onPlay asks for the choice (match.choice), and the turn waits. The player then
	// sends { type: "choose", seat, uid }, and the engine calls onChoose with the chosen card.
	resurrection: {
		name: "Resurrection",
		description: "Choose a unit card from your discard pile: it is played at once, and its ability happens too.",
		onPlay(match, card, seat) {
			const units = match[seat].discard.filter((c) => c.type === "unit");
			if (units.length > 0) {
				match.choice = { seat: seat, ability: "resurrection", from: "discard", cards: units.map((c) => c.uid) };
			}
		},
		onChoose(match, chosen, seat) {
			const discard = match[seat].discard;
			discard.splice(discard.indexOf(chosen), 1);
			comeIntoPlay(match, chosen, seat);
		},
	},

	spy: {
		name: "Spy",
		description: "Goes to your opponent's side of the board and draws you 2 cards.",
		goesToOpponent: true, // the engine puts it on their row: its power counts for them
		onPlay(match, card, seat) {
			const player = match[seat];
			player.hand.push(...player.deck.splice(0, 2)); // the top 2 cards of your deck
		},
	},

	reveal: {
		name: "Reveal",
		description: "Lets you see your opponent's hand.",
		onPlay(match, card, seat) {
			match[seat].seesOpponentHand = true; // until the round ends (the engine turns it off)
		},
	},

	steal: {
		name: "Steal",
		description: "Takes the top card of your opponent's deck into your hand.",
		onPlay(match, card, seat) {
			match[seat].hand.push(...match[other(seat)].deck.splice(0, 1));
		},
	},

	// THE HORN: a special card. You choose one of your rows; it goes in the slot beside that row, and every unit
	// in that row counts double (see powerOf below). One horn per row.
	horn: {
		name: "Horn",
		description: "Choose one of your rows: every unit in it counts double. One horn per row.",
		chooseRow: true,
		onPlay(match, card, seat, row) {
			match[seat].horns[row] = card;
		},
	},

	// THE BUFF: a unit that lifts the other units in its row: each of them counts +1, in any weather (see powerOf
	// below). Two buff units: +2, and so on. Nothing happens at the moment it's played, so its onPlay is empty.
	buff: {
		name: "Buff",
		description: "Every other unit in this row counts +1, even in bad weather.",
		onPlay() {},
	},

	// THE BOND (Gwent's Tight Bond, the handshake): bond cards of the same group (the `group` field in cards.js)
	// make each other stronger while they share a row. Two of them: each counts double. Three: each counts triple.
	// So three 4s are worth 4 x 3 + 4 x 3 + 4 x 3 = 36. Nothing happens at the moment one is played: the counting
	// is in powerOf below.
	bond: {
		name: "Bond",
		description: "With other Bond cards of the same group in its row, each counts its power times how many they are: two count double, three count triple.",
		onPlay() {},
	},

	// THE WISH (the Genie): a special card with no power. You choose one of the wishes (WISHES, below) and pay for
	// it by sacrificing units from your own rows: the power they show on the board must add up to the wish's cost
	// or more. The sacrificed units and the Genie go to your discard pile, then the wish comes true.
	// The move carries both choices: { type: "play", seat, uid, wish: "scorch", sacrifice: [12, 30] }.
	wish: {
		name: "Wish",
		description: "Choose a wish, then sacrifice units from your rows whose power adds up to its cost. The wish comes true.",
		needsWish: true, // the move says which wish, and which units pay for it
		onPlay(match, card, seat, row, target, wish) {
			const player = match[seat];
			for (const unit of wish.sacrifice) {
				const cards = player.rows[unit.row];
				cards.splice(cards.indexOf(unit), 1);
				player.discard.push(unit);
			}
			player.discard.push(card); // the Genie is used up
			WISHES[wish.id].grant(match, seat);
		},
	},

	// THE DECOY: a special card. You choose a unit on one of your rows: the decoy takes its place, and the unit goes
	// back to your hand, so you can play it again and use its ability again (a spy draws 2 more cards).
	// A Summon card played again only plays the related cards still in your hand or deck. The ones it brought the
	// first time are already on the board, so usually nothing more comes.
	// The decoy itself counts 0 and gets nothing from buffs or the horn (powerOf). It goes to the discard pile
	// with the rest of the row when the round ends.
	decoy: {
		name: "Decoy",
		description: "Choose a unit on one of your rows: it goes back to your hand, and the decoy takes its place.",
		targetsOwnUnit: true, // the move says which card: { type: "play", seat, uid, target: the unit's uid }
		onPlay(match, card, seat, row, target) {
			const player = match[seat];
			const cards = player.rows[target.row];
			cards.splice(cards.indexOf(target), 1, card); // the decoy takes the unit's exact spot in the row
			player.hand.push(target);
		},
	},

	// WEATHER: every weather ability works the same way; only the name and the row are different.
	// To add one, copy a block and change name, description and weatherRow. (The picture on the row: css/weather.css.)
	// One weather per row: while it's there, the engine won't let another one on that row be played.
	sunstroke: {
		name: "Sunstroke",
		description: "Every close-combat card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "close",
		onPlay: weather,
	},

	sandstorm: {
		name: "Sandstorm",
		description: "Every ranged card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "ranged",
		onPlay: weather,
	},

	rain: {
		name: "Rain",
		description: "Every siege card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "siege",
		onPlay: weather,
	},
};

// THE GENIE'S WISHES. Each one has a name, what it does, its cost (the power you must sacrifice), its picture and the
// code that makes it come true. SAMPLE costs: change the numbers freely. To add a wish, copy a block.
// image: the picture's file name in assets/wishes/, shown at the top of the wish's button in the wish window
// (js/ui/wish.js). Empty (""): a placeholder frame shows instead. About 3:2, like 600 x 400.
// The first two do what the Reveal and Steal abilities do; the third is Gwent's Scorch.
export const WISHES = {
	sight: {
		name: "Wish for sight",
		description: "You see one card of your opponent's hand, picked at random. It stays face up for you while they hold it.",
		cost: 2,
		image: "",
		grant(match, seat) {
			seeCards(match, seat, 1);
		},
	},
	steal: {
		name: "Wish for plunder",
		description: "You take the top card of your opponent's deck into your hand.",
		cost: 4,
		image: "",
		grant(match, seat) {
			match[seat].hand.push(...match[other(seat)].deck.splice(0, 1));
		},
	},
	scorch: {
		name: "Wish for fire",
		description: "The strongest unit on the board is destroyed. If several are equally strong, all of them, on both sides.",
		cost: 6,
		image: "",
		grant(match) {
			scorch(match);
		},
	},
};

// SEEING SINGLE CARDS: `seat` gets to see `count` cards of the opponent's hand, picked at random among the ones
// it can't see yet. Their uids go in player.seenCards, and the board shows those cards face up in the
// opponent's hand for as long as they're held. (Reveal is the other thing: the WHOLE hand, until the round ends.)
// The Genie's wish for sight shows 1; a leader ability can call this with 2.
// The picking uses the match's own random numbers (random.js), so it's the same card on both computers online.
// Gives back the cards that were shown.
export function seeCards(match, seat, count) {
	const player = match[seat];
	const hidden = match[other(seat)].hand.filter((c) => !player.seenCards.includes(c.uid));
	const shown = [];
	while (shown.length < count && hidden.length > 0) {
		const card = hidden.splice(randomInt(match, hidden.length), 1)[0];
		player.seenCards.push(card.uid);
		shown.push(card);
	}
	return shown;
}

// SCORCH: the strongest unit on the board goes to its side's discard pile. Several equally strong: all of them.
// "Strongest" is the power a card counts with right now (weather, bonds, buffs and horns included), and it can
// be your own card: the fire doesn't take sides. Gives back the cards it destroyed.
export function scorch(match) {
	const units = []; // every unit on the board: { card, seat, power }
	for (const seat of ["p1", "p2"]) {
		for (const row of Object.values(match[seat].rows)) {
			for (const card of row) {
				if (card.type === "unit") units.push({ card: card, seat: seat, power: powerOf(match, card, seat) });
			}
		}
	}
	if (units.length === 0) return [];
	const highest = Math.max(...units.map((u) => u.power));
	const burned = units.filter((u) => u.power === highest);
	for (const { card, seat } of burned) {
		const cards = match[seat].rows[card.row];
		cards.splice(cards.indexOf(card), 1);
		match[seat].discard.push(card);
	}
	return burned.map((u) => u.card);
}

// A CARD COMES INTO PLAY for `seat`: a unit goes on its row (a spy: on the opponent's row), then its ability
// happens. A special card is placed by its ability's onPlay (the horn beside a row, weather in the weather box).
// Used when a card is played from the hand (core/game.js), and when one comes back from the discard pile
// (Resurrection, above). row, target and wish: only for cards that need them (the horn's row, the decoy's unit,
// the Genie's wish as { id, sacrifice: the units that pay for it }).
export function comeIntoPlay(match, card, seat, row, target, wish) {
	const ability = ABILITIES[card.ability];
	if (card.type === "unit") {
		const side = ability && ability.goesToOpponent ? other(seat) : seat;
		match[side].rows[card.row].push(card);
	}
	if (ability) ability.onPlay(match, card, seat, row, target, wish);
}

// Shared by every weather ability: the card goes in the weather box. Its effect is in powerOf (below),
// and the engine empties the weather box when the round ends.
function weather(match, card) {
	match.weather.push(card);
}

// The weather card hitting this row right now, if there is one. It hits that row on both sides of the board.
export function weatherOn(match, row) {
	return match.weather.find((w) => ABILITIES[w.ability].weatherRow === row);
}

// The power a card on a row counts with right now. seat = whose row it's on ("p1" or "p2"). In this order:
//   1. weather on its row: it drops to 1
//   2. a bond card: times the number of bond cards of its group in the row (itself included)
//   3. buff units in its row: +1 for each one (a buff unit doesn't count itself)
//   4. a horn on its row: double all of that
// So in a sandstorm with 2 buff units in the row, an archer counts 1 + 2 = 3, and with a horn 3 x 2 = 6.
// The same order as Gwent's.
export function powerOf(match, card, seat) {
	if (card.type !== "unit") return 0; // a decoy on a row counts nothing
	const row = match[seat].rows[card.row];
	let power = weatherOn(match, card.row) ? Math.min(1, card.power) : card.power;
	if (card.ability === "bond") {
		power *= row.filter((c) => c.ability === "bond" && c.group === card.group).length;
	}
	for (const c of row) {
		if (c.ability === "buff" && c !== card) power++;
	}
	return match[seat].horns[card.row] ? power * 2 : power;
}

// The other seat: "p2" for "p1", "p1" for "p2".
export function other(seat) {
	return seat === "p1" ? "p2" : "p1";
}

// Takes a card out of one pile and puts it at the end of another (piles are arrays: deck, hand, a row, ...).
function move(card, from, to) {
	from.splice(from.indexOf(card), 1);
	to.push(card);
}
