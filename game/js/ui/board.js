// Shows the match on the board: puts the card elements in their zones and writes the numbers.
// It only reads the state, it never changes it. Call renderBoard(state) again after every move.
// Also here: holdToConfirm, for the board's buttons (Pass, Give up).
import { createCardElement } from "./card-factory.js";
import { ROWS } from "../core/cards.js";
import { powerOf } from "../core/abilities.js";

export function renderBoard(state) {
	for (const side of ["me", "op"]) {
		const player = state[side];

		let total = 0;
		for (const row of ROWS) {
			const score = sumPower(state, side, player.rows[row]);
			total += score;
			showRow(state, side, row);
			setText(`${side}-${row}-score`, score);
			// The slot beside the row: the horn, if one was played there.
			showCards(`${side}-${row}-special`, player.horns[row] ? [player.horns[row]] : []);
		}
		setText(`${side}-total`, total);

		setText(`${side}-name`, player.name);
		setText(`${side}-avatar`, player.name[0]); // first letter, until accounts have real avatars
		setText(`${side}-deck-name`, player.deckName);
		setText(`${side}-hand-count`, player.hand.length);
		setText(`${side}-deck-count`, player.deck.length);
		document.getElementById(`${side}-deck`).classList.toggle("empty", player.deck.length === 0);
		showCards(`${side}-leader`, player.leader ? [player.leader] : []);
		// The crown next to the leader is lit while the leader's ability can still be used.
		document.getElementById(`${side}-leader-crown`).classList.toggle("ready", player.leaderReady);
		showCards(`${side}-discard`, player.discard.slice(-1)); // only the top card shows

		// A lit gem for every life left.
		const gems = document.querySelectorAll(`#${side}-profile .gem`);
		gems.forEach((gem, i) => gem.classList.toggle("lost", i >= player.lives));
	}
	showCards("weather", state.weather);
	showCards("me-hand", sortHand(state.me.hand)); // the opponent's hand stays hidden
}

// Your hand in the order you see it: weather (special) cards on the left, then units from weakest to
// strongest, so the strongest card is on the right. Same power: by name, so copies sit side by side.
// It sorts a copy: the hand in the state keeps its own order.
function sortHand(cards) {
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
		if (event.button !== 0 || timer) return; // left button only, and only one countdown at a time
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

// A row's cards. Each one shows the power it counts with right now (weather and the horn change it).
function showRow(state, side, row) {
	const cards = state[side].rows[row];
	const elements = cards.map((card) => createCardElement(card, powerOf(state, card, side)));
	document.getElementById(`${side}-${row}`).replaceChildren(...elements);
}

function setText(id, text) {
	document.getElementById(id).textContent = text;
}

// A row's score: the power each card counts with right now (weather, the horn), added up.
function sumPower(state, side, cards) {
	let sum = 0;
	for (const card of cards) sum += powerOf(state, card, side);
	return sum;
}
