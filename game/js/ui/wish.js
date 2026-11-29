// THE GENIE'S WISH on the screen. Clicking the Genie in your hand (js/ui/play-card.js) starts it, in two steps:
//   1. THE WISH WINDOW: the wishes, each with what it does and what it costs. A wish you can't pay for (your
//      units on the board don't have enough power together) is greyed out. Click one.
//   2. THE SACRIFICE, back on the board: your units glow. Click the ones to sacrifice (click again to take one
//      back). The sum shows on the Genie card, where a card's power is, and in the bar under your hand:
//      "3 / 6". When it reaches the cost, "Grant the wish" lights up.
// Esc, "Cancel" or "Never mind" puts the Genie back in your hand: nothing has happened yet.
// Only when you grant the wish is one move sent to the engine, with both choices in it:
//   { type: "play", seat, uid, wish: "scorch", sacrifice: [12, 30] }
// The engine checks it like every move (core/game.js). The wishes and their costs: WISHES in core/abilities.js.
// The look is in css/match.css. The purple smoke in the corners while you wish: js/ui/genie-magic.js.
import { WISHES, powerOf, isTargetableUnit } from "../core/abilities.js";
import { ROWS } from "../core/cards.js";
import { getCardData } from "./card-factory.js";
import { playSound } from "./audio.js";
import { wishSmoke, endWishSmoke } from "./genie-magic.js";

const overlay = document.getElementById("wish");
const list = document.getElementById("wish-list");
const bar = document.getElementById("wish-bar");
const grantButton = document.getElementById("wish-grant");
const MY_UNITS = "#me-close .card, #me-ranged .card, #me-siege .card";

// The wish being made: { game, card (the Genie), onMove, wish (a wish id, once chosen), chosen (the uids to
// sacrifice) }. null when no wish is being made.
let wishing = null;

// play-card.js asks: while a wish is being made, clicks on the board belong to this file.
export function isWishing() {
	return wishing !== null;
}

// main.js calls this once.
export function setupWish() {
	document.getElementById("wish-cancel").addEventListener("click", stop);
	document.getElementById("wish-back").addEventListener("click", stop);
	grantButton.addEventListener("click", grant);
	document.addEventListener("keydown", (event) => {
		if (wishing && event.key === "Escape") stop();
	});
	// Step 2: a click on one of your targetable units adds it to the sacrifice, or takes it back (legendary units are immune).
	document.addEventListener("click", (event) => {
		if (!wishing || !wishing.wish) return;
		const el = event.target.closest(MY_UNITS);
		const card = el ? getCardData(el) : null;
		if (!isTargetableUnit(card)) return;
		if (wishing.chosen.has(card.uid)) wishing.chosen.delete(card.uid);
		else wishing.chosen.add(card.uid);
		playSound("card");
		showSacrifice();
	});
}

// Step 1. game = the match on screen ({ match, view, busy }), card = the Genie, onMove(move) sends the move.
export function openWish(game, card, onMove) {
	const match = game.match;
	const seat = game.view.me;
	if (game.busy || match.phase !== "play" || match.turn !== seat || match.choice) return; // not your move now
	wishing = { game: game, card: card, onMove: onMove, wish: null, chosen: new Set() };

	const power = myPower();
	document.getElementById("wish-text").textContent =
		`Each wish costs a sacrifice: units from your rows. Their power on the board now: ${power}.`;
	list.replaceChildren();
	for (const [id, wish] of Object.entries(WISHES)) {
		const button = document.createElement("button");
		button.className = "wish-option";
		button.disabled = wish.cost > power;
		button.append(wishPicture(wish), part("h3", wish.name), part("p", wish.description), part("span", `Sacrifice: ${wish.cost} power`));
		button.addEventListener("click", () => choose(id));
		list.append(button);
	}
	overlay.hidden = false;
	playSound("genie_wish"); // a harp and a magic swoosh (js/ui/audio.js)
	wishSmoke("window"); // purple smoke swirls in the corners of the screen
}

// A wish was clicked: step 2 starts.
function choose(id) {
	wishing.wish = id;
	overlay.hidden = true;
	bar.hidden = false;
	playSound("card");
	wishSmoke("sacrifice"); // the smoke stays, lighter, while you pick the units
	showSacrifice();
}

// Draws step 2 again after every click: which units are chosen, the sum on the Genie card and in the bar, and
// whether the wish can be granted yet.
function showSacrifice() {
	const wish = WISHES[wishing.wish];
	let sum = 0;
	for (const el of document.querySelectorAll(MY_UNITS)) {
		const card = getCardData(el);
		const isUnit = isTargetableUnit(card);
		const chosen = isUnit && wishing.chosen.has(card.uid);
		el.classList.toggle("target", isUnit); // the glow of a card you can click (css/board.css)
		el.classList.toggle("chosen", chosen);
		if (chosen) sum += shownPower(card);
	}
	document.getElementById("wish-bar-text").textContent = `${wish.name} · sacrifice ${sum} / ${wish.cost}`;
	grantButton.disabled = sum < wish.cost;

	// The sum on the Genie card itself, in the place of a card's power.
	const genie = document.querySelector(`#me-hand .card[data-uid="${wishing.card.uid}"]`);
	if (!genie) return;
	genie.classList.add("picked");
	let badge = genie.querySelector(".wish-sum");
	if (!badge) {
		badge = part("span", "", "power-badge wish-sum");
		genie.querySelector(".card-ribbon").prepend(badge);
	}
	badge.textContent = `${sum}/${wish.cost}`;
	badge.classList.toggle("up", sum >= wish.cost);
}

// "Grant the wish": the one move goes to the engine.
function grant() {
	const move = {
		type: "play",
		seat: wishing.game.view.me,
		uid: wishing.card.uid,
		wish: wishing.wish,
		sacrifice: [...wishing.chosen],
	};
	const onMove = wishing.onMove;
	stop();
	onMove(move);
}

// Ends the wish without sending anything: the window and the bar close, the glows and the sum go.
function stop() {
	if (!wishing) return;
	for (const el of document.querySelectorAll(MY_UNITS)) el.classList.remove("target", "chosen");
	const genie = document.querySelector(`#me-hand .card[data-uid="${wishing.card.uid}"]`);
	if (genie) {
		genie.classList.remove("picked");
		const badge = genie.querySelector(".wish-sum");
		if (badge) badge.remove();
	}
	overlay.hidden = true;
	bar.hidden = true;
	wishing = null;
	endWishSmoke();
}

// The power of all your sacrificeable units on the board together: the most you could sacrifice.
function myPower() {
	const { match, view } = wishing.game;
	let sum = 0;
	for (const row of ROWS) {
		for (const card of match[view.me].rows[row]) {
			if (isTargetableUnit(card)) sum += shownPower(card);
		}
	}
	return sum;
}

// The power a card shows on the board right now (weather, bonds, buffs and the horn counted): what it's worth
// as a sacrifice.
function shownPower(card) {
	return powerOf(wishing.game.match, card, wishing.game.view.me);
}

// The picture at the top of a wish's button: its image (`image` in WISHES, core/abilities.js, a file in
// assets/wishes/), or, while it has none, an empty frame that says so.
function wishPicture(wish) {
	const picture = part("div", "", "wish-picture");
	if (wish.image) picture.style.backgroundImage = `url("assets/wishes/${wish.image}")`;
	else picture.append(part("span", "Picture coming soon"));
	return picture;
}

// One piece of the wish window: an element with some text (and a class).
function part(tag, text, className = "") {
	const el = document.createElement(tag);
	el.className = className;
	el.textContent = text;
	return el;
}
