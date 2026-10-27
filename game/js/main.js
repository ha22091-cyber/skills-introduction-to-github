// ENTRY POINT: the only script index.html loads. It imports the other parts and starts the game.
import { createCard } from "./core/create-card.js";
import { DECKS, buildDeck, shuffle, draw } from "./core/deck.js";
import { renderBoard, holdToConfirm } from "./ui/board.js";
import { setupCardView } from "./card-factory/card-view.js";

console.log("Age of Mythology loaded");

// Right-click never opens the browser's menu; in the game it opens the card view. Developer tools: press F12.
document.addEventListener("contextmenu", (event) => event.preventDefault());
setupCardView();

// Open index.html?zones to see a dashed box around every board zone (handy when you change the board picture).
if (location.search.includes("zones")) {
	document.body.classList.add("show-zones");
}

// DEMO, until the rules engine exists (next step): the start of a match, shown on the board.
function createPlayer(name, deckList) {
	const player = {
		name: name,
		deckName: deckList.name,
		deck: buildDeck(deckList),
		hand: [],
		rows: { close: [], ranged: [], siege: [] },
		discard: [],
		leader: createCard(deckList.leader),
		leaderReady: true, // the crown stays lit until the leader's ability is used
		seesOpponentHand: false, // turned on by the Reveal ability
		lives: 2,
	};
	shuffle(player.deck);
	draw(player.deck, player.hand, 10);
	return player;
}

const state = {
	me: createPlayer("You", DECKS.storyteller),
	op: createPlayer("Opponent", DECKS.king),
	weather: [], // weather cards in play (their effect: powerOf in abilities.js)
	choice: null, // set when a player must pick a card first (e.g. Revive)
};
renderBoard(state);

// Pass and Give up: hold for 3 seconds. For now they only print the move they will be. The engine will
// apply these moves (and, online, send them to the other player): pass = you're done for this round, the
// opponent keeps playing until they pass too; give up = you lose the match right away.
holdToConfirm(document.getElementById("pass-button"), 3, () => {
	console.log("Move:", { type: "pass", side: "me" });
});
holdToConfirm(document.getElementById("give-up-button"), 3, () => {
	console.log("Move:", { type: "giveUp", side: "me" });
});

// DEMO: click your leader to use its ability, and the crown goes dark. (The engine will do this, and run the ability.)
document.getElementById("me-leader").addEventListener("click", () => {
	state.me.leaderReady = false;
	renderBoard(state);
});
