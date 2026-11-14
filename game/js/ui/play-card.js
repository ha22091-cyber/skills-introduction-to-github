// PLAYING A CARD: click a card in your hand to pick it up. It rises, and every place it can go glows: its row,
// your opponent's row for a spy, the weather box, the slots beside your rows for the horn, or for the decoy each
// unit on your rows (the one you click goes back to your hand).
// Click a glowing place to play it there. Click the card again, click anywhere else, or press Esc to put it back.
// The engine decides which places are allowed, so when it isn't your turn nothing glows and the card stays put.
import { getCardData } from "./card-factory.js";
import { ROWS } from "../core/cards.js";
import { ABILITIES } from "../core/abilities.js";
import { isAllowed } from "../core/game.js";
import { playSound, setupHoverSound } from "./audio.js";
import { openWish, isWishing } from "./wish.js";

let picked = null; // the card you picked up, or null
// Where it can go: [{ selector: "#me-close", move: { type: "play", ... } }, ...]. A selector is a CSS selector:
// a zone ("#me-close"), or one card on the board for the decoy ('#me-close .card[data-uid="17"]').
let places = [];

// main.js calls this once. game = the match on screen ({ match, view }, see match-flow.js),
// onMove(move) sends a move to the engine.
export function setupPlayCard(game, onMove) {
	setupHoverSound(document.getElementById("me-hand"));
	document.addEventListener("click", (event) => {
		if (isWishing()) return; // the Genie's wish is being made: its clicks belong to js/ui/wish.js
		const place = places.find((p) => event.target.closest(p.selector));
		if (place) {
			putBack();
			onMove(place.move);
			return;
		}
		const el = event.target.closest("#me-hand .card");
		const card = el ? getCardData(el) : null;
		// The Genie isn't put somewhere: clicking it opens the wish window (js/ui/wish.js).
		const ability = card ? ABILITIES[card.ability] : null;
		if (ability && ability.needsWish) {
			putBack();
			openWish(game, card, onMove);
			return;
		}
		if (card && card !== picked) pickUp(game, card, el);
		else putBack();
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && !isWishing()) putBack();
	});
}

function pickUp(game, card, el) {
	putBack(); // one card at a time
	// Only the places the engine allows (your turn, and e.g. not a row that already has a horn).
	const allowed = placesFor(game.match, card, game.view.me).filter((place) => isAllowed(game.match, place.move));
	if (allowed.length === 0) return;
	picked = card;
	places = allowed;
	el.classList.add("picked");
	for (const place of places) document.querySelector(place.selector).classList.add("target");
	playSound("card");
}

function putBack() {
	const el = document.querySelector("#me-hand .picked");
	if (el) el.classList.remove("picked");
	for (const place of places) document.querySelector(place.selector)?.classList.remove("target");
	picked = null;
	places = [];
}

// Every place a card from your hand could go: the zone on the board, and the move that plays it there.
// seat = the seat at the bottom of the screen (yours).
function placesFor(match, card, seat) {
	const ability = ABILITIES[card.ability];
	const move = { type: "play", seat: seat, uid: card.uid };
	if (ability && ability.chooseRow) {
		// The horn: the slot beside each of your rows. The move says which row.
		return ROWS.map((row) => ({ selector: `#me-${row}-special`, move: { ...move, row: row } }));
	}
	if (ability && ability.targetsOwnUnit) {
		// The decoy: every card on your rows. The move says which one (the engine says no to another decoy).
		return ROWS.flatMap((row) =>
			match[seat].rows[row].map((c) => ({
				selector: `#me-${row} .card[data-uid="${c.uid}"]`,
				move: { ...move, target: c.uid },
			})),
		);
	}
	if (ability && ability.weatherRow) return [{ selector: "#weather", move: move }];
	const place = ability && ability.goesToOpponent ? "op" : "me"; // a spy goes on your opponent's row
	return [{ selector: `#${place}-${card.row}`, move: move }];
}
