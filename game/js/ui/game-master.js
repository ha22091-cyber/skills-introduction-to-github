// THE GAME MASTER (2026-11-21): a special account with powers during a match, for testing cards and for showing the
// game in class. Who is one: the `role: "gm"` field on the player's record in Firebase (players/{uid}), which only
// the project's owner can set, by hand in the Firebase console (the security rules don't let a player write it).
// He logs in once (Multiplayer > Log in); Firebase remembers it in that browser, so the powers work in single player
// too, from his next match on.
//
// What he can do (all only on his own turn; taking or adding a card doesn't end it):
//   - see the opponent's hand: always face up on the board (and "Their hand" here, big)
//   - see both decks in draw order, and take any card of them into his hand
//   - put ANY card of the game into his hand (to test a new card)
//   - match controls: win or lose this round now, get a lost life back, end the match as the winner
// The rules side is in core/game.js (the "gm" moves): the engine checks every one of them, like any other move.
// Open the panel with the 👑 GM button under Give up, or the G key.
import { CARDS } from "../core/cards.js";
import { isAllowed } from "../core/game.js";
import { openCardView } from "./card-view.js";
import { openPicker } from "./picker.js";
import { createCardElement } from "./card-factory.js";
import { ABILITIES } from "../core/abilities.js";
import { playSound } from "./audio.js";

let game = null; // the match on screen (match-flow.js)
let send = null; // sends a move (doMove)
const panel = document.getElementById("gm-panel");
const button = document.getElementById("gm-button");

// main.js calls this once.
export function setupGameMaster(theGame, onMove) {
	game = theGame;
	send = onMove;
	watchAccount();
	button.addEventListener("click", openPanel);
	document.getElementById("gm-close").addEventListener("click", closePanel);
	panel.addEventListener("click", (event) => {
		if (event.target === panel) closePanel(); // a click on the dark background
	});
	for (const el of panel.querySelectorAll("[data-gm]")) el.addEventListener("click", () => act(el.dataset.gm));
	document.addEventListener("keydown", (event) => {
		if (!isOn()) return;
		if (event.key === "Escape" && !panel.hidden) closePanel();
		if ((event.key === "g" || event.key === "G") && !document.getElementById("board-screen").hidden && !isTyping()) {
			panel.hidden ? openPanel() : closePanel();
		}
	});
	// The button shows only on a Game Master's board (renderBoard runs after every move; this checks now and then).
	setInterval(() => (button.hidden = !isOn()), 500);
}

// Is this match's bottom seat a Game Master?
function isOn() {
	return Boolean(game.match && game.match.gm && game.match.gm[game.view.me]);
}

function isTyping() {
	return ["INPUT", "TEXTAREA"].includes(document.activeElement && document.activeElement.tagName);
}

// Asks Firebase, in the background, whether the account logged in here is a Game Master. The Firebase code is loaded
// only now (import()), so the game still starts without internet: then nobody is a Game Master.
async function watchAccount() {
	try {
		const accounts = await import("../net/accounts.js");
		accounts.onPlayerChange((player) => (game.gm = Boolean(player && player.role === "gm")));
	} catch {
		game.gm = false;
	}
}

// ---------- The panel ----------

function openPanel() {
	if (!isOn()) return;
	refresh();
	panel.hidden = false;
	playSound("explaining");
}

function closePanel() {
	panel.hidden = true;
}

// Each button is switched off when the engine wouldn't allow its move now (not your turn, no life to give back...).
function refresh() {
	const me = game.view.me;
	const op = game.view.op;
	const match = game.match;
	const myTurn = !game.busy && match.phase === "play" && match.turn === me && !match.choice;
	const can = {
		hand: true,
		"their-deck": match[op].deck.length > 0,
		"my-deck": match[me].deck.length > 0,
		any: myTurn,
		"win-round": isAllowed(match, { type: "gm", seat: me, op: "round", winner: me }),
		"lose-round": isAllowed(match, { type: "gm", seat: me, op: "round", winner: op }),
		life: isAllowed(match, { type: "gm", seat: me, op: "life" }),
		end: isAllowed(match, { type: "gm", seat: me, op: "end" }),
	};
	for (const el of panel.querySelectorAll("[data-gm]")) el.disabled = !can[el.dataset.gm];
	document.getElementById("gm-turn").textContent = myTurn
		? "Your turn: taking or adding a card doesn't end it."
		: "Wait for your turn to change anything (you can still look).";
	document.getElementById("gm-counts").textContent =
		`Their hand: ${match[op].hand.length} · Their deck: ${match[op].deck.length} · Your deck: ${match[me].deck.length}`;
}

function act(what) {
	const me = game.view.me;
	const op = game.view.op;
	const match = game.match;
	closePanel();
	switch (what) {
		case "hand":
			return openCardView(match[op].hand, 0, "👑 Their hand");
		case "their-deck":
			return pickFromDeck(op, "👑 Their deck, in draw order (the first is drawn next)");
		case "my-deck":
			return pickFromDeck(me, "👑 Your deck, in draw order (the first is drawn next)");
		case "any":
			return pickAnyCard();
		case "win-round":
			return send({ type: "gm", seat: me, op: "round", winner: me });
		case "lose-round":
			return send({ type: "gm", seat: me, op: "round", winner: op });
		case "life":
			return send({ type: "gm", seat: me, op: "life" });
		case "end":
			return send({ type: "gm", seat: me, op: "end" });
	}
}

// A deck in draw order: click the middle card to take it into your hand (on your turn), or just look (Esc closes).
function pickFromDeck(seat, title) {
	const me = game.view.me;
	const deck = game.match[seat].deck;
	if (deck.length === 0) return;
	openPicker(title, {
		items: deck,
		start: 0,
		render: big,
		describe: describe,
		onPick: (card) => send({ type: "gm", seat: me, op: "take", from: seat, uid: card.uid }),
	});
}

// Every card of the game (not leaders), even ones in no deck: click one to put a new copy into your hand.
function pickAnyCard() {
	const me = game.view.me;
	const all = Object.keys(CARDS)
		.filter((id) => CARDS[id].type !== "leader")
		.map((id) => ({ ...CARDS[id], id: id, uid: `gm-${id}` }));
	openPicker("👑 Any card of the game: click the middle one to put a copy in your hand", {
		items: all,
		start: 0,
		render: big,
		describe: describe,
		onPick: (card) => send({ type: "gm", seat: me, op: "spawn", id: card.id }),
	});
}

function big(card) {
	const el = createCardElement(card);
	el.classList.add("big");
	return el;
}

function describe(card) {
	const ability = ABILITIES[card.ability];
	const meta = card.type === "unit" ? `${card.row} · Power ${card.power}` : "Special card";
	return {
		meta: `${card.name} · ${meta}`,
		name: ability ? ability.name : "No special ability",
		text: ability ? ability.description : "This card simply adds its power to its row.",
	};
}
