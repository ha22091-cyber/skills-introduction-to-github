// PLAYING A CARD: click a card in your hand to pick it up. It rises, and every place it can go glows: its row,
// your opponent's row for a spy, the weather box, or the slots beside your rows for the horn.
// Click a glowing place to play it there. Click the card again, click anywhere else, or press Esc to put it back.
// No turns yet: you can play as many cards as you like. The game loop adds turns.
import { getCardData } from "./card-factory.js";
import { ROWS } from "../core/cards.js";
import { ABILITIES } from "../core/abilities.js";
import { canPlay } from "../core/game.js";

let picked = null; // the card you picked up, or null
let places = []; // where it can go: [{ zone: "me-close", move: { type: "play", ... } }, ...]

// main.js calls this once. onMove(move) sends a move to the engine.
export function setupPlayCard(state, onMove) {
	document.addEventListener("click", (event) => {
		const place = places.find((p) => event.target.closest(`#${p.zone}`));
		if (place) {
			putBack();
			onMove(place.move);
			return;
		}
		const el = event.target.closest("#me-hand .card");
		const card = el ? getCardData(el) : null;
		if (card && card !== picked) pickUp(state, card, el);
		else putBack();
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape") putBack();
	});
}

function pickUp(state, card, el) {
	putBack(); // one card at a time
	picked = card;
	// Only the places the engine allows (e.g. not a row that already has a horn).
	places = placesFor(card).filter((place) => canPlay(state, place.move));
	el.classList.add("picked");
	for (const place of places) document.getElementById(place.zone).classList.add("target");
}

function putBack() {
	const el = document.querySelector("#me-hand .picked");
	if (el) el.classList.remove("picked");
	for (const place of places) document.getElementById(place.zone).classList.remove("target");
	picked = null;
	places = [];
}

// Every place a card from your hand could go: the zone on the board, and the move that plays it there.
function placesFor(card) {
	const ability = ABILITIES[card.ability];
	const move = { type: "play", side: "me", uid: card.uid };
	if (ability && ability.chooseRow) {
		// The horn: the slot beside each of your rows. The move says which row.
		return ROWS.map((row) => ({ zone: `me-${row}-special`, move: { ...move, row: row } }));
	}
	if (ability && ability.weatherRow) return [{ zone: "weather", move: move }];
	const side = ability && ability.goesToOpponent ? "op" : "me"; // a spy goes on your opponent's row
	return [{ zone: `${side}-${card.row}`, move: move }];
}
