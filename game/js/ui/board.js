// Shows the match on the board: puts the card elements in their zones and writes the numbers.
// It only reads the state, it never changes it. Call renderBoard(match, view) again after every move.
// view says who sits where on the screen: { me: "p1", op: "p2" } puts p1 at the bottom. The zone ids in
// index.html use these places ("me-close", "op-hand-count", ...), the state uses seats (match.p1, match.p2).
// Also here: sortHand (the order you see your hand in) and holdToConfirm, for the board's buttons (Pass, Give up).
import { createCardElement, createCardBack } from "./card-factory.js";
import { markCard } from "./ability-effects.js";
import { ROWS } from "../core/cards.js";
import { powerOf, weatherOn } from "../core/abilities.js";
import { isAllowed, rowScore, totalScore } from "../core/game.js";

// The fan of the opponent's hand (showFan below). Sizes in design pixels, like in the CSS.
const FAN_TILT = 9; // how far its end cards lean, in degrees
const FAN_RISE = 7; // how much higher the end cards sit than the middle ones
const FAN_WIDTH = 132; // the widest the whole fan gets
const FAN_CARD = 50; // one card's width: the same number as --card-w for #op-hand in css/board.css

export function renderBoard(match, view) {
	for (const place of ["me", "op"]) {
		const seat = view[place];
		const player = match[seat];

		for (const row of ROWS) {
			showRow(match, seat, `${place}-${row}`, row);
			setText(`${place}-${row}-score`, rowScore(match, seat, row));
			// The slot beside the row: the horn, if one was played there.
			showCards(`${place}-${row}-special`, player.horns[row] ? [player.horns[row]] : []);
			showWeather(match, place, row);
		}
		setText(`${place}-total`, totalScore(match, seat));

		setText(`${place}-name`, player.name);
		setText(`${place}-avatar`, player.name[0]); // first letter, until accounts have real avatars
		setText(`${place}-deck-name`, player.deckName);
		setText(`${place}-hand-count`, player.hand.length);
		setText(`${place}-deck-count`, player.deck.length);
		const deck = document.getElementById(`${place}-deck`);
		deck.classList.toggle("empty", player.deck.length === 0);
		deck.dataset.faction = player.faction; // the deck's back: that faction's color and emblem (css/factions.css)
		showCards(`${place}-leader`, player.leader ? [player.leader] : []);
		// The crown next to the leader is lit while the leader's ability can still be used.
		document.getElementById(`${place}-leader-crown`).classList.toggle("ready", player.leaderReady);
		if (place === "me") {
			document.getElementById("me-leader").classList.toggle(
				"ready",
				match.phase === "play" && !match.choice && match.turn === seat && player.leaderReady,
			);
		}
		showCards(`${place}-discard`, player.discard.slice(-1)); // only the top card shows

		// The profile glows on that player's turn, and says "Passed" once they've passed.
		const profile = document.getElementById(`${place}-profile`);
		profile.classList.toggle("active", match.turn === seat);
		profile.classList.toggle("passed", player.passed);

		// A lit gem for every life left.
		const gems = document.querySelectorAll(`#${place}-profile .gem`);
		gems.forEach((gem, i) => gem.classList.toggle("lost", i >= player.lives));
	}
	showCards("weather", match.weather);
	showCards("me-hand", sortHand(match[view.me].hand));
	showFan(match, view); // the opponent's hand: face down

	// The buttons only work when the engine allows the move (Pass: only on your turn).
	document.getElementById("pass-button").disabled = !isAllowed(match, { type: "pass", seat: view.me });
	document.getElementById("give-up-button").disabled = !isAllowed(match, { type: "giveUp", seat: view.me });
}

// A hand in the order you see it: special cards on the left, then units from weakest to strongest, so the
// strongest card is on the right. Same power: by name, so copies sit side by side.
// It sorts a copy: the hand in the state keeps its own order.
export function sortHand(cards) {
	return [...cards].sort((a, b) => {
		// A negative answer puts a first, a positive answer puts b first.
		const aSpecial = a.type === "special";
		const bSpecial = b.type === "special";
		if (aSpecial !== bSpecial) return aSpecial ? -1 : 1;
		if (!aSpecial && a.power !== b.power) return a.power - b.power;
		return a.name.localeCompare(b.name);
	});
}
// HOLD TO CONFIRM: the button only works if you hold it down for a few seconds. Its label counts down
// (3, 2, 1), and letting go or moving off it cancels. So one misclick can't pass a round or lose the match.
export function holdToConfirm(button, seconds, onDone) {
	const label = button.textContent;
	let timer = null;

	function stop() {
		clearInterval(timer);
		timer = null;
		button.textContent = label;
		button.classList.remove("holding");
	}

	button.addEventListener("pointerdown", (event) => {
		if (event.button !== 0 || timer || button.disabled) return; // left button only, one countdown at a time
		let left = seconds;
		button.textContent = left;
		button.classList.add("holding");
		timer = setInterval(() => {
			left--;
			if (left > 0) {
				button.textContent = left;
			} else {
				stop();
				onDone();
			}
		}, 1000);
	});
	button.addEventListener("pointerup", stop);
	button.addEventListener("pointerleave", stop);
}

// Replaces whatever is in a zone with these cards.
function showCards(zoneId, cards) {
	document.getElementById(zoneId).replaceChildren(...cards.map((card) => createCardElement(card)));
}

// The opponent's hand: one card back for each card they hold, spread like a fan (css/board.css). The backs are in
// the order the cards were drawn, NOT sorted like your hand: sorted, their places would tell you which is which.
// A card you've been shown (Reveal, the Genie's wish for sight) lies face up among the backs.
function showFan(match, view) {
	const hand = match[view.op].hand;
	// The end cards lean FAN_TILT degrees; a small hand opens less (2 cards leaning 9 degrees apart would look odd).
	const lean = Math.min(FAN_TILT, 2.2 * (hand.length - 1));
	const seen = match[view.me].seenCards; // single cards you've been shown (Reveal, the Genie's wish for sight)
	const backs = hand.map((card, i) => {
		// A card you've been shown lies face up in their hand (right-click it to see it big). The others: a back.
		// A Game Master sees every card of it (view.seeAll, ui/game-master.js).
		if (view.seeAll || seen.includes(card.uid)) {
			const face = createCardElement(card);
			face.classList.add("seen");
			return face;
		}
		const el = createCardBack(card.uid, match[view.op].faction);
		// Where this card is in the fan: -1 at the left end, 0 in the middle, 1 at the right end.
		const t = hand.length > 1 ? (i / (hand.length - 1)) * 2 - 1 : 0;
		// The opponent holds the cards from the far side, so the fan opens towards you: the left cards lean
		// clockwise. The end cards also sit a little higher (t * t is 1 at both ends, 0 in the middle).
		el.style.setProperty("--tilt", `${-t * lean}deg`);
		el.style.setProperty("--rise", -t * t * FAN_RISE);
		return el;
	});
	const zone = document.getElementById("op-hand");
	zone.replaceChildren(...backs);
	// How far apart two cards sit: a little apart for a few cards, closer together the more there are, so the
	// whole fan never gets wider than FAN_WIDTH.
	const step = Math.min(FAN_CARD * 0.6, (FAN_WIDTH - FAN_CARD) / Math.max(1, hand.length - 1));
	zone.style.setProperty("--step", step);
}

// A row's cards. Each one shows the power it counts with right now (weather, buffs and the horn change it).
function showRow(match, seat, zoneId, row) {
	const cards = match[seat].rows[row];
	const elements = cards.map((card) => {
		const el = createCardElement(card, powerOf(match, card, seat));
		markCard(el, match, card); // the Old Man's token, the violet mark of Possessed (ability-effects.js)
		return el;
	});
	const zone = document.getElementById(zoneId);
	zone.replaceChildren(...elements);
	const ember = match[seat].embers && match[seat].embers[row];
	zone.classList.toggle("embers", Boolean(ember));
	if (ember) zone.dataset.embers = ember.turns;
	else delete zone.dataset.embers;
}

// The weather picture on a row: its two strips, under and over the cards (css/weather.css).
// data-weather picks the picture. It stays after the weather ends, so the picture can fade out.
function showWeather(match, place, row) {
	const card = weatherOn(match, row);
	for (const strip of ["weather", "dust"]) {
		const el = document.getElementById(`${place}-${row}-${strip}`);
		el.classList.toggle("active", Boolean(card));
		if (card) el.dataset.weather = card.ability;
	}
}

function setText(id, text) {
	document.getElementById(id).textContent = text;
}
