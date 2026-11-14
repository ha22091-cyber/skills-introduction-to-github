// CARD ANIMATIONS: when a card moves (hand -> row, deck -> hand, row -> discard pile), it flies there instead of
// jumping. The board is still drawn again in one go after every move (renderBoard). The trick is called FLIP:
//   1. takeSnapshot, just before the move: where is every card on the screen? (And which pile is each hidden one in?)
//   2. the move is carried out and the board is drawn again: every card is already in its new place
//   3. animateCards: each card that changed place is put back where it was, and flies to its new place
// Every card on the screen is followed by its uid, also the face-down ones in the opponent's hand. So a card the
// opponent plays leaves their hand, and a card they draw flies from their deck into it.
//
// What a flight looks like:
//   a short move (the cards in a row making room)        a plain slide
//   a long move (your hand -> a row)                     the card also lifts off the table in the middle of the
//                                                        way, and lands on the board with a flash
//   face down -> face up (out of a deck, out of the      the card turns over on the way
//   opponent's hand), or face up -> face down
//   several cards out of piles at once (the deal)        one after another
//   a card that leaves the screen (into a deck, under    a copy of it flies to the pile and fades. Several at
//   the top card of a discard pile)                      once (the rows emptying after a round): one after another
// It only reads the match, like board.js.
import { createCardBack } from "./card-factory.js";

export const MOVE_MS = 500; // how long a card's flight takes, in milliseconds
const DEAL_GAP_MS = 70; // the time between two cards coming out of piles at once
const SWEEP_GAP_MS = 28; // the time between two cards leaving for a pile at once
const FLASH_MS = 380; // how long the flash of a card landing on the board lasts
// Sizes in design pixels (the game is designed 1920 wide; pxSize below turns them into real pixels):
const FAR = 150; // a move longer than this is a "long move"
const LIFT = 26; // how high a card rises in the middle of a long move
const PILE_CARD = { width: 85, height: 122 }; // a card lying on a pile (a deck, a discard pile)

// root = the element whose cards are watched (the board screen, or the redraw window).
export function takeSnapshot(root, match, view) {
	const cards = new Map(); // uid -> { el, rect }: each card's element, and where it is on the screen
	for (const el of root.querySelectorAll(".card[data-uid]:not(.card-copy)")) {
		// A card that is still flying is measured where it lands, not somewhere along the way.
		for (const animation of el.getAnimations()) animation.finish();
		cards.set(Number(el.dataset.uid), { el: el, rect: el.getBoundingClientRect() });
	}
	return { cards: cards, piles: pileZones(match, view) };
}

// Starts the animations. Gives back how long until the last card has landed (0 when nothing moves), so the
// caller can wait that long.
export function animateCards(root, before, match, view) {
	const piles = pileZones(match, view);
	const px = pxSize();
	const onScreen = new Set();
	const dealt = new Map(); // zone id -> how many cards have come out of that pile so far, for the gap between them
	let swept = 0; // how many cards have left for a pile so far
	let longest = 0;

	for (const el of root.querySelectorAll(".card[data-uid]:not(.card-copy)")) {
		const uid = Number(el.dataset.uid);
		onScreen.add(uid);
		const to = el.getBoundingClientRect();
		const old = before.cards.get(uid);

		// It was on the screen already: it flies from where it was. Face down before and face up now (or the other
		// way around): it turns over, starting with the side it was showing.
		if (old) {
			let cover = null;
			if (isBack(old.el) && !isBack(el)) cover = createCardBack(null, old.el.dataset.faction);
			if (!isBack(old.el) && isBack(el)) cover = old.el.cloneNode(true);
			longest = Math.max(longest, fly(el, old.rect, to, 0, cover, px));
			continue;
		}

		// It comes out of a pile: the cards of one pile leave one after another (both decks deal at the same
		// time). A face-up card out of a deck starts face down.
		const zoneId = before.piles.get(uid);
		const from = pileBox(zoneId, px);
		if (!from) continue;
		const faceDown = zoneId.endsWith("-deck") && !isBack(el);
		const cover = faceDown ? createCardBack(null, factionAt(zoneId, match, view)) : null;
		const count = dealt.get(zoneId) || 0;
		const lands = fly(el, from, to, count * DEAL_GAP_MS, cover, px);
		if (lands > 0) dealt.set(zoneId, count + 1);
		longest = Math.max(longest, lands);
	}

	// Cards that left the screen: a copy flies to their pile.
	for (const [uid, old] of before.cards) {
		if (onScreen.has(uid)) continue;
		const to = pileBox(piles.get(uid), px);
		if (!to) continue;
		const gone = leaveCopy(root, old, to, Math.min(swept, 14) * SWEEP_GAP_MS);
		if (gone > 0) swept++;
		longest = Math.max(longest, gone);
	}
	return longest;
}

// Where each card that has no element of its own is: in a deck, or in a discard pile (under its top card).
// uid -> zone id, like "op-deck".
function pileZones(match, view) {
	const piles = new Map();
	for (const place of ["me", "op"]) {
		const player = match[view[place]];
		for (const card of player.deck) piles.set(card.uid, `${place}-deck`);
		for (const card of player.discard) piles.set(card.uid, `${place}-discard`);
	}
	return piles;
}

// The faction of the player a pile belongs to ("op-deck" -> the opponent's), for the back of a card out of it.
function factionAt(zoneId, match, view) {
	const place = zoneId.startsWith("me") ? "me" : "op";
	return match[view[place]].faction;
}

function isBack(el) {
	return el.classList.contains("card-back");
}

// One design pixel in real pixels (the same number as --px in css/style.css).
function pxSize() {
	return document.getElementById("game").getBoundingClientRect().width / 1920;
}

// The box of a card lying in the middle of a pile's zone.
function pileBox(zoneId, px) {
	if (!zoneId) return null;
	const zone = document.getElementById(zoneId).getBoundingClientRect();
	const width = PILE_CARD.width * px;
	const height = PILE_CARD.height * px;
	return {
		left: zone.left + zone.width / 2 - width / 2,
		top: zone.top + zone.height / 2 - height / 2,
		width: width,
		height: height,
	};
}

// Lets a card fly from the box `from` to where it is now (`to`), after `delay` ms.
// cover: for a card that turns over on the way, the side it shows first (see turnOver); otherwise null.
// Gives back when it lands, in ms from now (0 when it has nothing to do).
function fly(el, from, to, delay, cover, px) {
	const move = shift(to, from);
	if (!move && !cover) return 0;
	const { dx, dy, scale } = move || { dx: 0, dy: 0, scale: 1 };
	// Web Animations: el.animate(keyframes, timing) plays the keyframes, then the element is back to its normal
	// style. fill "backwards": while it waits for its turn (delay), it already sits at the first keyframe.
	const timing = { duration: MOVE_MS, delay: delay, easing: "ease-in-out", fill: "backwards" };

	// THE FLIGHT. A pose is where the card is along the way: part 1 = back where it was, part 0 = at its new place.
	// turn = how far it's turned over, in degrees (perspective makes the turn look 3D, not flat).
	// z-index 40: above the other cards while it flies, under the banners and windows.
	const depth = `perspective(${900 * px}px)`;
	const pose = (part, turn) => ({
		transform: `translate(${dx * part}px, ${dy * part}px) ${depth} scale(${1 + (scale - 1) * part}) rotateY(${turn}deg)`,
		zIndex: 40,
	});
	if (cover) {
		// Turning over: half a turn until it's edge-on (90 degrees), then the other half from the other side
		// (-90 back to 0). Starting the second half at -90 instead of going on to 180 keeps the card from
		// showing mirrored.
		el.animate([pose(1, 0), { ...pose(0.5, 90), offset: 0.5 }, { ...pose(0.5, -90), offset: 0.5 }, pose(0, 0)], timing);
		turnOver(el, cover, timing);
	} else {
		el.animate([pose(1, 0), pose(0, 0)], timing);
	}

	// A LONG MOVE: the card also rises and grows a little in the middle of the way, as if lifted off the table.
	// This is a second animation on top of the flight: `translate` and `scale` are CSS properties of their own,
	// separate from `transform`, so the two add up.
	if (Math.hypot(dx, dy) > FAR * px) {
		el.animate(
			[
				{ translate: "0 0", scale: "1", easing: "ease-out" },
				{ translate: `0 ${-LIFT * px}px`, scale: "1.14", easing: "ease-in" },
				{ translate: "0 0", scale: "1" },
			],
			{ duration: MOVE_MS, delay: delay, fill: "backwards" },
		);
		// Landing on the board (a row, a horn's slot, the weather box): a flash that fades. With only a first
		// keyframe, the animation ends at the card's normal look.
		if (el.closest(".row-cards, .row-special, #weather")) {
			const flash = `0 0 ${4 * px}px ${2 * px}px rgba(255, 236, 170, 0.95), 0 0 ${30 * px}px ${10 * px}px rgba(255, 200, 80, 0.85)`;
			el.animate([{ boxShadow: flash, filter: "brightness(1.7)", offset: 0 }], {
				duration: FLASH_MS,
				delay: delay + MOVE_MS,
				easing: "ease-out",
			});
		}
	}
	return delay + MOVE_MS;
}

// A card turning over in flight. For the first half of the turn, `cover` lies on top of it: the side it was
// showing before (a card back for a card that ends face up, the old face for one that ends face down).
// At the half-way point the card is edge-on: the cover goes, and the second half shows the card's own side.
// The cover's animation has the same timing as the flight, so it goes at exactly that moment.
function turnOver(el, cover, timing) {
	cover.classList.remove("picked", "target");
	cover.classList.add("card-copy", "card-cover"); // card-copy: not a real card, the snapshots skip it
	cover.removeAttribute("data-uid");
	el.append(cover);
	cover.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], {
		...timing,
		fill: "both",
	});
	// A timer, not the animation's "finish" event: that event can come late (e.g. while the tab is in the background).
	setTimeout(() => cover.remove(), timing.delay + timing.duration);
}

// A copy of a card that has left the screen: it starts where the card was, flies to its pile after `delay` ms,
// fades on arrival, and is removed. Gives back when it's gone, in ms from now (0 when the card was at the pile
// already).
function leaveCopy(root, old, to, delay) {
	const dx = to.left + to.width / 2 - (old.rect.left + old.rect.width / 2);
	const dy = to.top + to.height / 2 - (old.rect.top + old.rect.height / 2);
	if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return 0;
	const copy = old.el.cloneNode(true);
	copy.classList.remove("picked", "target");
	copy.classList.add("card-copy"); // not a real card: the snapshots skip it
	place(root, copy, old.rect);
	// The copy can have another size than the card had (a card from the opponent's small hand becomes a normal
	// card here), so both ends of the flight are scaled from the copy's own size.
	const own = copy.getBoundingClientRect();
	copy.animate(
		[
			{ transform: `scale(${old.rect.width / own.width})`, opacity: 1, zIndex: 40 },
			{ opacity: 1, offset: 0.7 },
			{ transform: `translate(${dx}px, ${dy}px) scale(${to.width / own.width})`, opacity: 0.3, zIndex: 40 },
		],
		{ duration: MOVE_MS, delay: delay, easing: "ease-in-out", fill: "both" }, // both: it waits at the start, and stays at the pile until removed
	);
	// A timer, not the animation's "finish" event: that event can come late (e.g. while the tab is in the background).
	setTimeout(() => copy.remove(), delay + MOVE_MS);
	return delay + MOVE_MS;
}

// Puts a copy over the root, not clickable, with its middle on the middle of `box`. It keeps its own size.
function place(root, el, box) {
	el.style.position = "absolute";
	el.style.pointerEvents = "none";
	root.append(el);
	const rootBox = root.getBoundingClientRect();
	const own = el.getBoundingClientRect();
	el.style.left = `${box.left + box.width / 2 - own.width / 2 - rootBox.left}px`;
	el.style.top = `${box.top + box.height / 2 - own.height / 2 - rootBox.top}px`;
}

// What it takes to put box `a` onto box `b`: how far to move it (dx, dy) and how much to resize it (scale).
// null when they're already in the same place.
function shift(a, b) {
	const dx = b.left + b.width / 2 - (a.left + a.width / 2);
	const dy = b.top + b.height / 2 - (a.top + a.height / 2);
	const scale = b.width / a.width;
	if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.01) return null;
	return { dx: dx, dy: dy, scale: scale };
}
