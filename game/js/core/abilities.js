// Every ability, by id: the name players see, what it does, and the code that makes it happen.
// The code only changes the match state (where cards are, who sees what); the board redraws itself after.
// DRAFT names and descriptions from your idea list in docs/rules.md: rename them to fit the theme.
//
// How the engine (next step) will use these. Nothing calls them yet:
//   onPlay(match, card, side)      when a card is played, or a leader uses its ability.
//                                  The engine has already taken the card out of the hand, and put a unit on its row.
//                                  match = { me, op, weather, choice }, side = "me" or "op" (who played it)
//   onChoose(match, chosen, side)  for abilities where the player picks a card: onPlay sets match.choice
//                                  (the game waits), the player picks, then the engine calls onChoose.
export const ABILITIES = {
	summon: {
		name: "Summon",
		description: "Also plays every card from your deck that has the same group.",
		onPlay(match, card, side) {
			if (!card.group) return;
			const player = match[side];
			const related = player.deck.filter((c) => c.group === card.group && c.row);
			for (const c of related) move(c, player.deck, player.rows[c.row]);
		},
	},

	revive: {
		name: "Revive",
		description: "Choose a unit card from your discard pile: it is played onto its row.",
		onPlay(match, card, side) {
			const units = match[side].discard.filter((c) => c.row);
			if (units.length > 0) {
				match.choice = { side: side, ability: "revive", cards: units.map((c) => c.uid) };
			}
		},
		onChoose(match, chosen, side) {
			const player = match[side];
			move(chosen, player.discard, player.rows[chosen.row]);
		},
	},

	spy: {
		name: "Spy",
		description: "Goes to your opponent's side of the board and draws you 2 cards.",
		onPlay(match, card, side) {
			const player = match[side];
			move(card, player.rows[card.row], match[other(side)].rows[card.row]); // its power now counts for them
			player.hand.push(...player.deck.splice(0, 2)); // the top 2 cards of your deck
		},
	},

	reveal: {
		name: "Reveal",
		description: "Lets you see your opponent's hand.",
		onPlay(match, card, side) {
			match[side].seesOpponentHand = true; // how long it lasts: decide in docs/rules.md
		},
	},

	steal: {
		name: "Steal",
		description: "Takes the top card of your opponent's deck into your hand.",
		onPlay(match, card, side) {
			match[side].hand.push(...match[other(side)].deck.splice(0, 1));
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

// The power a card counts with right now: 1 if a weather card hits its row, otherwise its own power.
export function powerOf(match, card) {
	const hit = match.weather.some((w) => ABILITIES[w.ability].weatherRow === card.row);
	return hit ? 1 : card.power;
}

// The other side: "me" for "op", "op" for "me".
function other(side) {
	return side === "me" ? "op" : "me";
}

// Takes a card out of one pile and puts it at the end of another (piles are arrays: deck, hand, a row, ...).
function move(card, from, to) {
	from.splice(from.indexOf(card), 1);
	to.push(card);
}
