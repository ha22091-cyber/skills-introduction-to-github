// CARD ANIMATIONS: when a card moves (hand -> row, deck -> hand, row -> discard pile), it glides there instead of
// jumping. The board is still drawn again in one go after every move (renderBoard). The trick is called FLIP:
//   1. takeSnapshot, just before the move: where is every card on the screen? (And which pile is each hidden one in?)
//   2. the move is carried out and the board is drawn again: every card is already in its new place
//   3. animateCards: each card that changed place is put back where it was, and slides to its new place
// A card that wasn't on the screen before (in a deck, or in the opponent's hidden hand) starts at that pile.
// A card that leaves the screen (under the top card of a discard pile, or back into a deck) leaves a copy behind
// for a moment, which slides to the pile and disappears.
// It only reads the match, like board.js.

export const MOVE_MS = 450; // how long a card takes to slide, in milliseconds

// root = the element whose cards are watched (the board screen, or the redraw window).
export function takeSnapshot(root, match, view) {
	const cards = new Map(); // uid -> { el, rect }: each card's element, and where it is on the screen
	for (const el of root.querySelectorAll(".card")) {
		// A card that is still sliding is measured where it lands, not somewhere along the way.
		for (const animation of el.getAnimations()) animation.finish();
		cards.set(Number(el.dataset.uid), { el: el, rect: el.getBoundingClientRect() });
	}
	return { cards: cards, piles: pileZones(match, view) };
}

// Gives back how many cards are moving, so the caller knows whether to wait MOVE_MS.
export function animateCards(root, before, match, view) {
	const piles = pileZones(match, view);
	const onScreen = new Set();
	let moving = 0;

	for (const el of root.querySelectorAll(".card")) {
		const uid = Number(el.dataset.uid);
		onScreen.add(uid);
		const to = el.getBoundingClientRect();
		const old = before.cards.get(uid);
		const from = old ? old.rect : pileBox(before.piles.get(uid), to);
		if (from && slide(el, from, to)) moving++;
	}

	// Cards that left the screen: a copy slides to their pile.
	for (const [uid, old] of before.cards) {
		if (onScreen.has(uid)) continue;
		const to = pileBox(piles.get(uid), old.rect);
		if (to && leaveCopy(root, old, to)) moving++;
	}
	return moving;
}

// Where each card that has no element of its own is: its deck, its discard pile, or the opponent's hidden hand
// (their "Hand" counter). uid -> zone id.
function pileZones(match, view) {
	const piles = new Map();
	for (const place of ["me", "op"]) {
		const player = match[view[place]];
		for (const card of player.deck) piles.set(card.uid, `${place}-deck`);
		for (const card of player.discard) piles.set(card.uid, `${place}-discard`);
		if (place === "op") {
			for (const card of player.hand) piles.set(card.uid, "op-hand-count");
		}
	}
	return piles;
}

// A card-shaped box in the middle of a pile's zone. Smaller than the card when the zone is small (the "Hand"
// counter), so a card from the opponent's hand grows out of it.
function pileBox(zoneId, card) {
	if (!zoneId) return null;
	const zone = document.getElementById(zoneId).getBoundingClientRect();
	const scale = Math.min(1, Math.max(0.3, zone.height / card.height));
	const width = card.width * scale;
	const height = card.height * scale;
	return {
		left: zone.left + zone.width / 2 - width / 2,
		top: zone.top + zone.height / 2 - height / 2,
		width: width,
		height: height,
	};
}

// Starts the element at `from` and lets it glide to where it is now (`to`). false when it hasn't moved.
function slide(el, from, to) {
	const offset = shift(to, from);
	if (!offset) return false;
	// Web Animations: from the first keyframe to the second, then the element is back to its normal style.
	// z-index 40: above the other cards while it flies, under the banners and windows.
	el.animate(
		[
			{ transform: offset, zIndex: 40 },
			{ transform: "none", zIndex: 40 },
		],
		{ duration: MOVE_MS, easing: "ease-in-out" },
	);
	return true;
}

// A copy of a card that has left the screen: it starts where the card was and glides to its pile, then goes.
function leaveCopy(root, old, to) {
	const offset = shift(old.rect, to);
	if (!offset) return false;
	const box = root.getBoundingClientRect();
	const copy = old.el.cloneNode(true);
	copy.classList.remove("picked");
	copy.style.position = "absolute";
	copy.style.left = `${old.rect.left - box.left}px`;
	copy.style.top = `${old.rect.top - box.top}px`;
	copy.style.pointerEvents = "none";
	root.append(copy);
	copy.animate(
		[
			{ transform: "none", zIndex: 40 },
			{ transform: offset, zIndex: 40 },
		],
		{ duration: MOVE_MS, easing: "ease-in-out", fill: "forwards" }, // forwards: it stays at the pile until removed
	);
	// A timer, not the animation's "finish" event: that event can come late (e.g. while the tab is in the background).
	setTimeout(() => copy.remove(), MOVE_MS);
	return true;
}

// The CSS transform that moves (and resizes) box `a` onto box `b`, or null when they're already in the same place.
function shift(a, b) {
	const dx = b.left + b.width / 2 - (a.left + a.width / 2);
	const dy = b.top + b.height / 2 - (a.top + a.height / 2);
	const scale = b.width / a.width;
	if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.01) return null;
	return `translate(${dx}px, ${dy}px) scale(${scale})`;
}
