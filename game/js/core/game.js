// THE ENGINE: every move in a match is an action object, like { type: "play", side: "me", uid: 17 }, and
// applyAction is the one function that carries it out. Your clicks, the AI and (later) the other player online
// all send their moves here, so the rules live in one place.
// Data and logic only, no HTML, like everything in core/.
// So far it knows one move: playing a card. Turns, passing and rounds come with the game loop.
import { ROWS } from "./cards.js";
import { ABILITIES, other } from "./abilities.js";

// Carries out a move if it's allowed, and returns true. A move that isn't allowed changes nothing: false.
export function applyAction(match, action) {
	if (action.type === "play") return playCard(match, action);
	console.error("The engine doesn't know this move yet:", action);
	return false;
}

// Is this play allowed right now? applyAction asks before doing anything, and the board asks to know which
// places to light up. (Online, the other player's moves will get the same check.)
// A play: { type: "play", side: "me" or "op", uid: the card's uid, row: only for the horn }
export function canPlay(match, action) {
	const player = match[action.side];
	const card = player.hand.find((c) => c.uid === action.uid);
	if (!card) return false; // the card has to be in that player's hand
	const ability = ABILITIES[card.ability];
	if (ability && ability.chooseRow) {
		return ROWS.includes(action.row) && !player.horns[action.row]; // one of their rows, with no horn yet
	}
	return true;
}

function playCard(match, action) {
	if (!canPlay(match, action)) return false;
	const player = match[action.side];
	const card = player.hand.find((c) => c.uid === action.uid);
	const ability = ABILITIES[card.ability];

	player.hand.splice(player.hand.indexOf(card), 1);
	// A unit goes on its row: the player's own, or the opponent's for a spy. A special card is placed by its ability.
	if (card.type === "unit") {
		const owner = ability && ability.goesToOpponent ? match[other(action.side)] : player;
		owner.rows[card.row].push(card);
	}
	if (ability) ability.onPlay(match, card, action.side, action.row);
	return true;
}
