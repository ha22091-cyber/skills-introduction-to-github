// THE RED KING'S CRIMSON FLAME on the screen (2026-11-28). The rules are in core/abilities.js (crimson_flame); this
// file only draws them. Both players see all of it. The fire itself was simulated in Blender and plays as flipbooks
// (css/crimson-flame.css): the blaze, the burst of flame, the burning row.
//   THE CALL       his leader card glows crimson (and the crimson_flame sound plays)
//   THE BLAZE      (2026-11-29: it came in place of the fireballs) the fire rises out of the row he picked and fills
//                  it, the way the rain and the sunstroke fill their rows, then dies down
//   CRIMSON BARRAGE  while the row blazes, the flames hit the units on it, one after another. Each hit flares up on
//                  the card, shakes it and takes 1 off its power; a unit that drops to 0 burns to ash
//   SCORCHING EMBERS  the blaze dies down into glowing coals and rising sparks (css/crimson-flame.css), and the row
//                  keeps burning like that for its 3 turns
//   THE BURN       at the start of each of those turns the flames flare up over every unit on the row, and the
//                  power drops by 1 as the flames reach it
// match-flow.js calls: takeFireLook before a move, crimsonFlame for the leader's move (before the board is drawn
// again, so the flames hit the cards where they are), and playEmberBurns while drawing any move (the burn
// happens when a turn starts, so it can come after any move; it also chars the cards the blaze burnt as they
// fly to the discard pile).
// The pictures: assets/effects/fire-blaze.webp, fire-burst.webp, fire-row.webp (simulated in Blender; the scripts
// that built them are not part of the game).
// The sounds: crimson_flame, fire_hit, embers_burn (js/ui/audio.js).
import { ROWS } from "../core/cards.js";
import { other } from "../core/abilities.js";
import { playSound } from "./audio.js";

const BLAZE_START_MS = 200; // when the fire rises out of the row, after his card starts to glow
const BLAZE_MS = 1250; // the blaze, from the first flame to the last (its flipbook: 20 frames, css/crimson-flame.css)
const FIRST_HIT_MS = 300; // Crimson Barrage: the first hit, after the blaze starts (the flames are high by then)
const HIT_GAP_MS = 130; // the time between two hits (6 hits: the last one before the flames sink)
const CATCH_MS = 450; // Scorching Embers: when the coals start to glow under the blaze, after it starts
const BURST_MS = 500; // how long a burst of flame lasts (its flipbook: 12 frames, css/crimson-flame.css)
const FLOAT_MS = 950; // how long a floating "−1" stays
const SWEEP_MS = 520; // Scorching Embers: how long the fire takes to run out to the ends of the row
// The sounds get loud a little after they start, so they start a little before the flames they go with.
const HIT_SOUND_EARLY_MS = 80;
const BURN_SOUND_EARLY_MS = 250;

// Before a move: how many turns of Scorching Embers each row still had, and how many rounds were over.
export function takeFireLook(match) {
	const embers = {};
	for (const seat of ["p1", "p2"]) {
		embers[seat] = {};
		for (const row of ROWS) embers[seat][row] = match[seat].embers?.[row]?.turns || 0;
	}
	return { embers: embers, rounds: match.rounds.length, burnt: [] }; // burnt: filled by Crimson Barrage
}

// THE LEADER'S MOVE (action: { type: "leader", seat, mode, row }). Call it BEFORE the board is drawn again: the
// cards are hit where they lie now. before: what the screen said before the move (match-flow.js).
// Gives back a promise that is kept when the last flame is out.
export async function crimsonFlame(board, match, view, action, before) {
	const px = board.getBoundingClientRect().width / 1920;
	const enemy = other(action.seat);
	const leaderEl = board.querySelector(`#${placeOf(action.seat, view)}-leader .card`) || board.querySelector(`#${placeOf(action.seat, view)}-leader`);
	const zone = board.querySelector(`#${placeOf(enemy, view)}-${action.row}`);
	if (!zone) return;

	// The call: his card glows crimson. Then the fire rises out of the row.
	if (leaderEl) {
		leaderEl.classList.add("fire-cast");
		setTimeout(() => leaderEl.classList.remove("fire-cast"), 1400);
	}
	blaze(board, zone, BLAZE_START_MS);

	if (action.mode === "spread") return barrage(board, match, enemy, action.row, zone, before, px);
	if (action.mode === "embers") return ignite(zone);
}

// CRIMSON BARRAGE. The engine has already dealt the 6 damage (at random); the screen reads who was hit how many
// times by comparing before and after, and the flames hit them one at a time while the row blazes, in a shuffled order.
async function barrage(board, match, enemy, row, zone, before, px) {
	const now = new Map(match[enemy].rows[row].map((card) => [card.uid, card]));
	const hits = [];
	const burnt = new Set();
	for (const el of zone.querySelectorAll(".card[data-uid]")) {
		const uid = Number(el.dataset.uid);
		const card = now.get(uid);
		let times = 0;
		if (card) {
			times = (before.abilities.boosts.get(uid) || 0) - (card.boost || 0);
		} else {
			// Not on the row any more: burnt. It took as many hits as it had power.
			times = Number(before.look.powers.get(String(uid))?.text) || 1;
			burnt.add(uid);
			if (before.fire) before.fire.burnt.push(uid);
		}
		for (let i = 0; i < Math.max(0, times); i++) hits.push({ uid: uid, el: el });
	}
	shuffle(hits);
	hits.length = Math.min(hits.length, 6);

	const left = new Map(); // uid -> hits still to come
	for (const hit of hits) left.set(hit.uid, (left.get(hit.uid) || 0) + 1);
	hits.forEach((hit, i) => {
		const start = BLAZE_START_MS + FIRST_HIT_MS + i * HIT_GAP_MS;
		const to = centerOf(board, hit.el);
		setTimeout(() => playSound("fire_hit"), start - HIT_SOUND_EARLY_MS);
		setTimeout(() => {
			burst(board, { x: to.x, y: to.y + 10 * px }, 170 * px, 0, i, "fire-lick");
			shake(hit.el, 9 * px);
			hit.el.classList.remove("fire-hit");
			void hit.el.offsetWidth; // starts the red flash again
			hit.el.classList.add("fire-hit");
			floatText(board, to, "−1", px);
			const badge = hit.el.querySelector(".power-badge");
			if (badge && badge.textContent.trim() !== "" && !isNaN(Number(badge.textContent))) {
				badge.textContent = String(Math.max(0, Number(badge.textContent) - 1));
			}
			left.set(hit.uid, left.get(hit.uid) - 1);
			if (left.get(hit.uid) === 0 && burnt.has(hit.uid)) {
				hit.el.classList.add("fire-burnt"); // it burns to ash
				burst(board, to, 300 * px, 120, i + 1);
			}
		}, start);
	});

	const lastHit = hits.length ? BLAZE_START_MS + FIRST_HIT_MS + (hits.length - 1) * HIT_GAP_MS + BURST_MS : 0;
	await wait(Math.max(lastHit, BLAZE_START_MS + BLAZE_MS));
	// The numbers on the cards are already down: tell effects.js, so they don't count down a second time.
	for (const el of zone.querySelectorAll(".card[data-uid]")) {
		const old = before.look.powers.get(el.dataset.uid);
		const badge = el.querySelector(".power-badge");
		if (old && badge) old.text = badge.textContent;
	}
}

// SCORCHING EMBERS: as the blaze sinks, the coals under it start to glow, and stay (board.js keeps them).
async function ignite(zone) {
	setTimeout(() => {
		zone.classList.add("embers", "fire-flare");
		zone.dataset.embers = "3"; // the 3 turns it burns, on the row's flame badge (css/board.css)
	}, BLAZE_START_MS + CATCH_MS);
	await wait(BLAZE_START_MS + BLAZE_MS);
	zone.classList.remove("fire-flare");
}

// THE BURN, at the start of a turn. Called while a move is drawn, AFTER the board was drawn again and the cards were
// sent flying (animate.js). start: when the move's card lands, in ms from now. Gives back { late, ms } like
// playAbilityEffects (ability-effects.js): the number changes that wait for the flames, and when the last flame is out.
export function playEmberBurns(board, match, view, before, start) {
	const late = [];
	let ms = 0;
	if (!before.fire) return { late: late, ms: ms };
	// The units the blaze burnt fly to the discard pile charred, and cool down on the way.
	for (const uid of before.fire.burnt) {
		for (const el of board.querySelectorAll(`.card[data-uid="${uid}"]`)) {
			el.animate([{ filter: ASH, opacity: 0.5 }, { filter: "none", opacity: 1 }], { duration: 600, easing: "ease-in" });
		}
	}
	if (match.rounds.length !== before.fire.rounds) return { late: late, ms: ms }; // a round ended: no burn
	const px = board.getBoundingClientRect().width / 1920;
	const frame = board.getBoundingClientRect();
	const boosts = boostsNow(match);
	let delay = start + 150;
	for (const seat of ["p1", "p2"]) {
		for (const row of ROWS) {
			// Did this row burn in this move? Its turns went down by 1. Or it was set alight in this move (3 turns)
			// and the opponent's turn came straight after, so it burnt once already (2 left).
			const had = before.fire.embers[seat][row];
			const has = match[seat].embers?.[row]?.turns || 0;
			const was = had || (has ? 3 : 0);
			if (!was || has !== was - 1) continue;
			const zoneId = `${placeOf(seat, view)}-${row}`;
			const zone = board.querySelector(`#${zoneId}`);
			if (!zone) continue;
			const at = delay;
			setTimeout(() => playSound("embers_burn"), Math.max(0, at - BURN_SOUND_EARLY_MS));
			setTimeout(() => {
				zone.classList.add("fire-flare");
				setTimeout(() => zone.classList.remove("fire-flare"), 900);
			}, at);
			// The flames lick up over every unit on the row; its number drops as they reach it.
			[...zone.querySelectorAll(".card[data-uid]")].forEach((el, i) => {
				const uid = Number(el.dataset.uid);
				const c = centerOf(board, el);
				burst(board, { x: c.x, y: c.y + 20 * px }, 170 * px, at + i * 60, i, "fire-lick");
				if (!((boosts.get(uid) ?? 0) < (before.abilities.boosts.get(uid) ?? 0))) return; // not hurt (a legendary)
				const old = Number(before.look.powers.get(el.dataset.uid)?.text);
				const badge = el.querySelector(".power-badge");
				const amount = badge && !isNaN(old) ? Number(badge.textContent) - old : 0;
				if (amount) {
					late.push({ uid: uid, zone: zoneId, amount: amount, at: at + i * 60 + 250 });
					setTimeout(() => floatText(board, c, `−${-amount}`, px), at + i * 60 + 250);
				}
			});
			// A unit the embers burnt to 0 has left the row already (the board was drawn again): a copy of it stays
			// where it was and burns there, and the card in the discard pile shows once the flames are out.
			const box = zone.getBoundingClientRect();
			for (const [uid, old] of before.board.cards) {
				const x = old.rect.left + old.rect.width / 2;
				const y = old.rect.top + old.rect.height / 2;
				const wasHere = x > box.left && x < box.right && y > box.top && y < box.bottom; // it lay on this row
				if (!wasHere || !match[seat].discard.some((card) => card.uid === uid)) continue; // not burnt
				const gone = at + 900;
				for (const el of board.querySelectorAll(`.card[data-uid="${uid}"]`)) {
					el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: gone });
				}
				ghostBurns(board, old, at);
				const r = old.rect;
				burst(board, { x: r.left + r.width / 2 - frame.left, y: r.top + r.height / 2 - frame.top }, 260 * px, at + 200, uid);
			}
			ms = Math.max(ms, at + 1100);
			delay += 300; // two burning rows don't flare at the same moment
		}
	}
	return { late: late, ms: ms };
}

const ASH = "brightness(0.3) sepia(1) saturate(3) hue-rotate(-30deg)"; // the look of a charred card

// Every unit's boost on the board now, by uid.
function boostsNow(match) {
	const boosts = new Map();
	for (const seat of ["p1", "p2"]) {
		for (const row of ROWS) for (const card of match[seat].rows[row]) boosts.set(card.uid, card.boost || 0);
	}
	return boosts;
}

// A copy of a burnt card where it lay (old: { el, rect } from before the move): it burns at `at` ms, and is gone.
function ghostBurns(board, old, at) {
	const copy = old.el.cloneNode(true);
	copy.classList.remove("picked", "target", "fire-hit");
	copy.classList.add("card-copy"); // not a real card: the snapshots skip it (animate.js)
	copy.removeAttribute("data-uid");
	copy.style.position = "absolute";
	copy.style.pointerEvents = "none";
	copy.style.zIndex = "44";
	board.append(copy);
	const frame = board.getBoundingClientRect();
	const own = copy.getBoundingClientRect();
	copy.style.left = `${old.rect.left - frame.left + (old.rect.width - own.width) / 2}px`;
	copy.style.top = `${old.rect.top - frame.top + (old.rect.height - own.height) / 2}px`;
	copy.style.scale = `${old.rect.width / own.width}`;
	copy.animate(
		[
			{ filter: "none", opacity: 1 },
			{ filter: "brightness(1.8) sepia(1) saturate(5) hue-rotate(-25deg)", opacity: 1, offset: 0.35 },
			{ filter: ASH, opacity: 0 },
		],
		{ duration: 900, delay: at, easing: "ease-in", fill: "both" },
	);
	setTimeout(() => copy.remove(), at + 950);
}

// ---------- The pieces ----------

// THE BLAZE: the fire rises out of the whole row, from end to end, and dies down again. It covers the row and
// reaches up above it (its size: css/crimson-flame.css). It starts after `delay` ms; the hit sound marks it.
function blaze(board, zone, delay) {
	const frame = board.getBoundingClientRect();
	const row = zone.getBoundingClientRect();
	const at = { x: row.left + row.width / 2 - frame.left, y: row.bottom - frame.top };
	const el = effect(board, "fire-blaze", at, delay + BLAZE_MS + 50);
	el.style.setProperty("--w", `${row.width}px`);
	el.style.setProperty("--h", `${row.height}px`);
	el.style.animationDelay = `${delay}ms`;
	setTimeout(() => playSound("fire_hit"), Math.max(0, delay - HIT_SOUND_EARLY_MS));
	setTimeout(() => {
		zone.classList.add("fire-flare");
		setTimeout(() => zone.classList.remove("fire-flare"), 900);
	}, delay + 150);
}

// A burst of flame at `at`, `size` px across, starting after `delay` ms. variant: any number; an odd one mirrors the
// flames, so the bursts don't all lean the same way.
function burst(board, at, size, delay, variant, className = "fire-burst") {
	const el = effect(board, `${className}${Math.abs(variant) % 2 ? " mirror" : ""}`, at, delay + BURST_MS + 50);
	el.style.setProperty("--s", `${size}px`);
	el.style.animationDelay = `${delay}ms`; // the flipbook starts with it
	el.animate(
		[
			{ opacity: 0, scale: 0.8 },
			{ opacity: 1, scale: 1, offset: 0.12 },
			{ opacity: 1, scale: 1.08 },
		],
		{ duration: BURST_MS, delay: delay, easing: "ease-out", fill: "both" },
	);
}

// A floating "−1" over a card (the same look as the other abilities' numbers, css/ability-effects.css).
function floatText(board, at, text, px) {
	const el = effect(board, "fx-float down", at, FLOAT_MS + 50, text);
	el.animate(
		[
			{ opacity: 0, translate: "0 0", scale: 0.5 },
			{ opacity: 1, scale: 1.3, offset: 0.18 },
			{ opacity: 1, scale: 1, translate: `0 ${-22 * px}px`, offset: 0.7 },
			{ opacity: 0, scale: 1, translate: `0 ${-48 * px}px` },
		],
		{ duration: FLOAT_MS, easing: "ease-out", fill: "both" },
	);
}

// A quick left-right shake, on top of whatever else moves the card.
function shake(el, far) {
	const steps = [0, -1, 1, -0.8, 0.8, -0.5, 0.5, 0].map((part) => ({ translate: `${part * far}px 0` }));
	el.animate(steps, { duration: 320, composite: "add" });
}

// An effect's element over the board, with its middle at `at`. It's removed after `life` ms.
function effect(board, className, at, life, text = "") {
	const el = document.createElement("div");
	el.className = `fx ${className}`;
	el.textContent = text;
	el.style.left = `${at.x}px`;
	el.style.top = `${at.y}px`;
	board.append(el);
	setTimeout(() => el.remove(), life);
	return el;
}

// Where an element's middle is, measured from the board's top-left corner.
function centerOf(board, el) {
	const frame = board.getBoundingClientRect();
	const r = el.getBoundingClientRect();
	return { x: r.left + r.width / 2 - frame.left, y: r.top + r.height / 2 - frame.top };
}

// "me" for the player at this screen, "op" for the other one (the ids of the board's zones start with it).
function placeOf(seat, view) {
	return seat === view.me ? "me" : "op";
}

function shuffle(list) {
	for (let i = list.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[list[i], list[j]] = [list[j], list[i]];
	}
}

function wait(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
