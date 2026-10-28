// Every ability, by id: the name players see, what it does, and the code that makes it happen.
// The code only changes the match state (where cards are, who sees what); the board redraws itself after.
// DRAFT names and descriptions from your idea list in docs/rules.md: rename them to fit the theme.
//
// How the engine (core/game.js) uses these:
//   onPlay(match, card, seat, row) when a card is played, or a leader uses its ability.
//                                  The engine has already taken the card out of the hand, and put a unit on its row
//                                  (a spy on the opponent's row). A special card is placed by its onPlay.
//                                  match = the whole match (core/game.js), seat = "p1" or "p2" (who played it),
//                                  row = the row the player chose (only for chooseRow: the horn)
//   onChoose(match, chosen, seat)  for abilities where the player picks a card: onPlay sets match.choice
//                                  (the game waits), the player picks, then the engine calls onChoose.
//                                  Not called yet: the choice window comes with the game loop.
// Settings the engine and the board read:
//   goesToOpponent: true           the unit goes on the opponent's row (the spy)
//   chooseRow: true                the player picks one of their rows for it (the horn)
//   weatherRow: "close"            the row a weather card hits
export const ABILITIES = {
	summon: {
		name: "Summon",
		description: "Also plays every card from your deck that has the same group.",
		onPlay(match, card, seat) {
			if (!card.group) return;
			const player = match[seat];
			const related = player.deck.filter((c) => c.group === card.group && c.row);
			for (const c of related) move(c, player.deck, player.rows[c.row]);
		},
	},

	revive: {
		name: "Revive",
		description: "Choose a unit card from your discard pile: it is played onto its row.",
		onPlay(match, card, seat) {
			const units = match[seat].discard.filter((c) => c.row);
			if (units.length > 0) {
				match.choice = { seat: seat, ability: "revive", cards: units.map((c) => c.uid) };
			}
		},
		onChoose(match, chosen, seat) {
			const player = match[seat];
			move(chosen, player.discard, player.rows[chosen.row]);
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

	// WEATHER: every weather ability works the same way; only the name and the row are different.
	// To add one, copy a block and change name, description and weatherRow.
	freeze: {
		name: "Freeze",
		description: "Every close-combat card, on both sides, counts as power 1 until the round ends.",
		weatherRow: "close",
		onPlay: weather,
	},

	rain: {
		name: "Rain",
		description: "Every siege card, on both sides, counts as power 1 until the round ends.",
		weatherRow: "siege",
		onPlay: weather,
	},
};

// Shared by every weather ability: the card goes in the weather box. Its effect is in powerOf (below),
// and the engine empties the weather box when the round ends.
function weather(match, card) {
	match.weather.push(card);
}

// The power a card on a row counts with right now. seat = whose row it's on ("p1" or "p2").
// Weather on its row: 1 instead of its own power. A horn on its row: double that (so with both: 2).
export function powerOf(match, card, seat) {
	const hit = match.weather.some((w) => ABILITIES[w.ability].weatherRow === card.row);
	const power = hit ? 1 : card.power;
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
