// SMALL EFFECTS AROUND A MOVE: a score that ticks over when the card lands, a card's power that jumps when
// weather or a horn hits it, a life gem that breaks when a round is lost.
// The board (board.js) always draws the match as it is NOW, all at once. That's simple, but a number would change
// while the card that changes it is still in the air. So, like the card animations (animate.js):
//   1. takeLook, just before the move: what do the numbers say?
//   2. the move is carried out and the board is drawn again
//   3. showChanges: each number that changed shows its OLD value a moment longer, then pops to the new one
// It only touches what's on the screen, never the match.

import { getCardData } from "./card-factory.js";

const POP_MS = 420; // how long a number's pop lasts
const GEM_MS = 800; // how long a life gem takes to break
const GEM_ON = "assets/icons/icon_gem_on.png"; // the lit gem's picture (the broken one is in css/board.css, .gem.lost)
const SHARDS = 8; // how many little pieces fly off a breaking gem
const UP = "#0b6b1f"; // a number that went up flashes green...
const DOWN = "#b3121f"; // ...and one that went down, red (the same colors as a card's power badge, css/card.css)

let moveNumber = 0; // counts the moves shown, so a late timer can tell it belongs to an older move
let brokenGems = []; // gems waiting to break (see loseLife)

// Before a move: what every score says, and the power every card on a row shows.
export function takeLook(board) {
	const scores = new Map(); // element id -> its text
	for (const el of board.querySelectorAll(".row-score, .total-score")) scores.set(el.id, el.textContent);
	const powers = new Map(); // card uid -> { text, className } of its power badge
	for (const badge of board.querySelectorAll(".row-cards .card[data-uid] .power-badge")) {
		powers.set(badge.closest(".card").dataset.uid, { text: badge.textContent, className: badge.className });
	}
	return { scores: scores, powers: powers };
}

// After the board is drawn again. delay: when the played card lands, in ms: the numbers change then.
// late: changes that wait for an ability's effect instead (ability-effects.js), each { uid, zone, amount, at }:
//   the card `uid`, lying in the row with the id `zone` ("op-close"), changes by `amount` at `at` ms from now.
//   Its row's score and its side's total wait with it. Example: Possessed lands at 500; its victim's -4 shows at
//   940, when the shadow grips it, and the Qareen's +4 at 1400, when the stolen power arrives.
export function showChanges(board, before, delay, late = []) {
	moveNumber++;
	const thisMove = moveNumber;

	// The scores. Their elements stay on the page from move to move, so a timer from an older move must not
	// write into them any more: that's what thisMove is checked for.
	for (const el of board.querySelectorAll(".row-score, .total-score")) {
		const old = before.scores.get(el.id);
		if (old === undefined || old === "") continue;
		const mine = late.filter((l) => el.id === `${l.zone}-score` || el.id === `${l.zone.split("-")[0]}-total`);
		const steps = stepsTo(Number(el.textContent), delay, mine);
		el.textContent = old;
		playSteps(el, Number(old), steps, (value) => {
			if (thisMove !== moveNumber) return false;
			el.textContent = value;
			return true;
		});
	}

	// The power on each card. These badges are new elements (the board makes new cards every time it draws),
	// so a late timer only ever writes into its own move's cards.
	for (const badge of board.querySelectorAll(".row-cards .card[data-uid] .power-badge")) {
		const card = badge.closest(".card");
		const old = before.powers.get(card.dataset.uid);
		const mine = late.filter((l) => String(l.uid) === card.dataset.uid);
		if (!old && mine.length === 0) continue;
		const now = { value: Number(badge.textContent), className: badge.className };
		const own = getCardData(card).power; // the card's own power: a number above it shows green, below it red
		const steps = stepsTo(now.value, delay, mine);
		const write = (value, className) => {
			badge.textContent = value;
			badge.className = className;
		};
		// A card that's new on its row (the Qareen) has no old number: it starts at the first step's.
		if (old) write(old.text, old.className);
		else write(steps[0].value, colorOf(steps[0].value, own));
		playSteps(badge, old ? Number(old.text) : steps[0].value, steps, (value) => {
			write(value, value === now.value ? now.className : colorOf(value, own));
			return true;
		});
	}
}

// The values a number goes through to reach `now`: at `delay` everything except the late changes, then each late
// change at its own time. Gives back [{ at, value }, ...].
function stepsTo(now, delay, late) {
	const ordered = [...late].sort((a, b) => a.at - b.at);
	let value = now;
	for (const l of ordered) value -= l.amount;
	const steps = [{ at: delay, value: Math.max(0, value) }];
	for (const l of ordered) {
		value += l.amount;
		steps.push({ at: Math.max(delay, l.at), value: Math.max(0, value) });
	}
	return steps;
}

// Shows each step at its time, with a pop, skipping a step that changes nothing. shown: the number on the screen
// now. write(value) puts a number on the screen; it gives back false when it must not (a newer move took over).
function playSteps(el, shown, steps, write) {
	for (const step of steps) {
		if (step.value === shown) continue;
		const up = step.value > shown;
		shown = step.value;
		later(step.at, () => {
			if (write(step.value)) pop(el, up);
		});
	}
}

// A power badge's class for a number: green above the card's own power, red below it.
function colorOf(value, own) {
	if (value > own) return "power-badge up";
	if (value < own) return "power-badge down";
	return "power-badge";
}

// A player just lost a life: their gem number `index` (0 or 1) on the profile at `place` ("me" or "op") has gone
// dark. This keeps it looking lit until breakGems() is called: the match flow calls that when the round's
// result shows, so the gem breaks at that moment and not while the last card is still landing.
// How: an animation that starts at the lit look, paused on its first frame.
export function loseLife(place, index) {
	const gem = document.querySelectorAll(`#${place}-profile .gem`)[index];
	if (!gem) return;
	// The lit picture is in the first two steps only. After them the gem's real picture (the cracked one) comes
	// back, halfway between the 2nd and the last step: right when the gem has shrunk, as if it just cracked.
	const animation = gem.animate(
		[
			{ backgroundImage: `url("${GEM_ON}")`, transform: "scale(1)", filter: "brightness(1)" },
			{ backgroundImage: `url("${GEM_ON}")`, transform: "scale(2)", filter: "brightness(2.6)", offset: 0.3 },
			{ transform: "scale(0.5)", filter: "brightness(1)", offset: 0.65 },
			{ transform: "scale(1)" }, // no picture here: it ends at the gem's real look now, cracked
		],
		{ duration: GEM_MS, easing: "ease-out", fill: "backwards" },
	);
	animation.pause();
	brokenGems.push(animation);
}

export function breakGems() {
	for (const animation of brokenGems) {
		animation.play();
		setTimeout(() => shatter(animation.effect.target), GEM_MS * 0.3); // the pieces fly when the gem is biggest
	}
	brokenGems = [];
}

// Little red pieces fly out of a breaking gem in every direction and fade away.
function shatter(gem) {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // a player who asked for less movement
	const size = gem.offsetWidth; // the pieces fly about one gem away, whatever size the screen gives the gem
	for (let i = 0; i < SHARDS; i++) {
		const shard = document.createElement("span");
		shard.className = "gem-shard";
		gem.append(shard);
		const angle = (i / SHARDS) * 2 * Math.PI + Math.random() * 0.5; // around the circle, a little random
		const distance = size * (0.8 + Math.random() * 0.6);
		const x = Math.cos(angle) * distance;
		const y = Math.sin(angle) * distance;
		shard.animate(
			[
				{ transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
				{ transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${Math.random() * 360}deg)`, opacity: 0 },
			],
			{ duration: 600, easing: "ease-out", fill: "forwards" },
		).onfinish = () => shard.remove();
	}
}

// Runs `action` after `ms` milliseconds, or right away when there's nothing to wait for.
function later(ms, action) {
	if (ms > 0) setTimeout(action, ms);
	else action();
}

// A number pops: big and colored (green when it went up, red when down), then back to its normal look.
// With only a first keyframe, the animation ends at the element's normal style.
function pop(el, up) {
	el.animate([{ transform: "scale(1.6)", color: up ? UP : DOWN, offset: 0 }], { duration: POP_MS, easing: "ease-out" });
}
