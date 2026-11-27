// THE REDRAW WINDOW, at the start of the match: you may swap up to 2 cards of your starting hand.
// Click a card to swap it for the top card of your deck (the old one goes back into the deck, at a random spot).
// "Done" keeps the hand as it is. Each click is a move for the engine: { type: "redraw", seat, uid }, and
// { type: "keepHand", seat } for Done. Right-click a card to see it big, like on the board.
import { createCardElement, getCardData } from "./card-factory.js";
import { sortHand } from "./board.js";
import { playSound, setupHoverSound } from "./audio.js";

const overlay = document.getElementById("redraw");
const handZone = document.getElementById("redraw-hand");

// match-flow.js calls this once. game = the match on screen, onMove(move) sends a move to the engine.
export function setupRedraw(game, onMove) {
	setupHoverSound(handZone);
	handZone.addEventListener("click", (event) => {
		const el = event.target.closest(".card");
		if (el && onMove({ type: "redraw", seat: game.view.me, uid: getCardData(el).uid })) playSound("card");
	});
	document.getElementById("redraw-done").addEventListener("click", () => {
		onMove({ type: "keepHand", seat: game.view.me });
	});
}

// Opens the window with the hand of `seat`, or draws it again after a swap.
export function showRedraw(match, seat, title) {
	const left = match[seat].redrawsLeft;
	document.getElementById("redraw-title").textContent = title;
	document.getElementById("redraw-left").textContent = left === 1 ? "1 swap left" : `${left} swaps left`;
	handZone.replaceChildren(...sortHand(match[seat].hand).map((card) => createCardElement(card)));
	// The window opens (it was hidden): its sound, like the reference. Not after a swap, when it's already open.
	if (overlay.hidden) playSound("redraw");
	overlay.hidden = false;
}

export function hideRedraw() {
	overlay.hidden = true;
	handZone.replaceChildren();
}
