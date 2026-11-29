// THE GENIE'S MAGIC (2026-11-28, made again the same evening): violet magic smoke and a pulse, simulated in Blender.
//   1. WHILE YOU MAKE A WISH (only you see it, nothing has been played yet): smoke rolls into the four corners of
//      the screen and keeps swirling there. That's all. js/ui/wish.js calls wishSmoke("window") when the wish
//      window opens, wishSmoke("sacrifice") while you pick the units (lighter, so you can see the board), and
//      endWishSmoke() when it closes ("Never mind"): the smoke drifts back out of the corners.
//   2. WHEN A WISH IS GRANTED, BOTH players see it. match-flow.js calls wishGranted() for every Genie move (yours,
//      the computer's, the online opponent's):
//        0.65 s  a purple pulse bursts out of the middle of the rows: a ring of smoke that spreads over the board
//                (with the burst of the genie_granted sound). The corner smoke, if it's there, is blown away.
//                Every card shakes as the ring passes it; the sacrificed units fade out in violet.
//        ~1.7 s  the board is drawn again (the sacrificed units are in the discard pile), and a banner names the
//                wish (match-flow.js)
// The pictures are flipbooks (one frame under the other), simulated in Blender:
//   assets/effects/genie-corner-in.webp, genie-corner-loop.webp  the smoke of one corner (rolling in, then
//       swirling); the four corners are mirrored copies of it
//   assets/effects/genie-pulse.webp  the pulse
// The look and the timings of the pictures: css/genie-magic.css. The sounds (genie_wish, genie_granted) are the
// same as before. It only touches the screen, never the match.
import { playSound } from "./audio.js";

const PULSE_MS = 650; // when the pulse starts (the sound's burst is at about 0.7 s)
const PULSE_FRAMES = 13;
const PULSE_FPS = 18; // as in css/genie-magic.css: 13 frames in 0.722 s
// How far the ring has spread at each frame of the pulse, as a part of the picture's half-width (measured on the
// Blender frames). After the last one it fades out where it is.
const RING = [0.06, 0.13, 0.34, 0.48, 0.58, 0.66, 0.7, 0.73, 0.76, 0.79, 0.83];
const PULSE_W = 1500; // the pulse's size on the 1920 x 1080 board (as .genie-pulse in the CSS)
const PULSE_H = 1150;
const SHAKE_MS = 380; // one card's shake
const FAR_EXTRA_MS = 150; // the cards beyond the ring's reach: at most this long after its last step
const FADE_MS = 450; // a sacrificed unit fading out
const LEAVE_MS = 1400; // the corner smoke drifting out (as .leaving in the CSS)
const FAST_LEAVE_MS = 900; // ...or blown out by the pulse (.leaving.fast)
const GRACE_MS = 350; // the wish window closed: the smoke waits a moment, as a granted wish follows at once
const CORNERS = ["bl", "tr", "br", "tl"]; // in the order they start: they don't all come in at the same moment
const CORNER_GAP_S = 0.09;

let layer = null; // the layer over the whole screen: made the first time it's needed
let leaveTimer = 0;
let hideTimer = 0;

// The layer: a violet glow at the edges, and the smoke of each corner (each corner has two flipbooks: the smoke
// rolling in, then the smoke swirling).
function getLayer() {
	if (layer) return layer;
	layer = piece("");
	layer.id = "genie-magic";
	layer.hidden = true;
	layer.append(piece("genie-glow"));
	CORNERS.forEach((corner, i) => {
		const box = piece("genie-corner");
		box.dataset.corner = corner;
		box.style.setProperty("--delay", `${(i * CORNER_GAP_S).toFixed(2)}s`);
		box.append(piece("genie-cloud in"), piece("genie-cloud loop"));
		layer.append(box);
	});
	document.getElementById("game").append(layer);
	return layer;
}

// Shows the layer with these classes (css/genie-magic.css): "smoke" (the corner smoke is there), "sacrifice"
// (lighter), "leaving" (the smoke drifts out), "fast" (it's blown out), "granted". A hidden layer is shown first
// and drawn once as it rests, so the change is animated instead of just appearing.
function show(classes) {
	const el = getLayer();
	clearTimeout(leaveTimer);
	clearTimeout(hideTimer);
	if (el.hidden) {
		el.className = "";
		el.hidden = false;
		void el.offsetWidth;
	}
	el.className = classes;
	return el;
}

// Hides the layer after `ms`, and takes away what was left in it.
function hideAfter(ms) {
	clearTimeout(hideTimer);
	hideTimer = setTimeout(() => {
		for (const old of layer.querySelectorAll(".genie-pulse")) old.remove();
		layer.className = "";
		layer.hidden = true;
	}, ms);
}

// 1. The smoke while you make a wish. step: "window" (the wish window) or "sacrifice" (picking the units).
export function wishSmoke(step) {
	show(step === "sacrifice" ? "smoke sacrifice" : "smoke");
	preload("genie-pulse.webp"); // the wish will likely be granted: the pulse is ready by then
}

// The wish window closed (a wish granted, or "Never mind"): the smoke drifts out, unless a granted wish comes
// first (then the pulse blows it away: see wishGranted).
export function endWishSmoke() {
	if (!layer || layer.hidden || layer.classList.contains("granted")) return;
	clearTimeout(leaveTimer);
	leaveTimer = setTimeout(() => {
		layer.classList.add("leaving");
		hideAfter(LEAVE_MS);
	}, GRACE_MS);
}

// 2. A wish is granted. board: the board screen. sacrifice: the uids of the units given for it.
// Call it BEFORE the board is drawn again: the cards are shaken where they are now.
// Gives back { gone, done }: promises kept when the pulse has passed every card (the board can be drawn again),
// and when everything has faded.
export function wishGranted(board, sacrifice = []) {
	const smoky = Boolean(layer && !layer.hidden && layer.classList.contains("smoke"));
	const el = show(smoky ? "granted smoke" : "granted"); // the smoke stays until the pulse, if it was there
	playSound("genie_granted");
	const game = document.getElementById("game").getBoundingClientRect();
	const px = game.width / 1920;

	// The pulse, in the middle of the rows. Made now (so its picture starts loading now), shown at PULSE_MS.
	const rows = [...board.querySelectorAll(".row-cards")].map((zone) => zone.getBoundingClientRect());
	const mid = {
		x: (Math.min(...rows.map((r) => r.left)) + Math.max(...rows.map((r) => r.right))) / 2,
		y: (Math.min(...rows.map((r) => r.top)) + Math.max(...rows.map((r) => r.bottom))) / 2,
	};
	const pulse = piece("genie-pulse");
	pulse.style.left = `${mid.x - game.left}px`;
	pulse.style.top = `${mid.y - game.top}px`;
	pulse.style.animationDelay = `${PULSE_MS}ms`;
	el.append(pulse);
	if (smoky) leaveTimer = setTimeout(() => el.classList.add("leaving", "fast"), PULSE_MS); // the pulse blows it away

	// Every card shakes as the ring passes it; the sacrificed units fade out in violet.
	const given = new Set(sacrifice.map(String));
	let last = PULSE_MS;
	for (const card of board.querySelectorAll(".card")) {
		const r = card.getBoundingClientRect();
		if (!r.width) continue; // not on the screen
		const far = Math.hypot((r.left + r.width / 2 - mid.x) / ((PULSE_W / 2) * px), (r.top + r.height / 2 - mid.y) / ((PULSE_H / 2) * px));
		const at = PULSE_MS + reachMs(far);
		if (given.has(card.dataset.uid) && card.closest(".row-cards")) {
			card.animate(VIOLET_FADE, { duration: FADE_MS, delay: at, easing: "ease-in", fill: "forwards" });
			setTimeout(() => card.classList.add("genie-gone"), at + FADE_MS);
			last = Math.max(last, at + FADE_MS);
		} else {
			shake(card, at, Math.max(0.5, 1 - far * 0.4) * 14 * px); // stronger near the middle
			last = Math.max(last, at + SHAKE_MS);
		}
	}
	const over = Math.max(last, PULSE_MS + 1000 * (PULSE_FRAMES / PULSE_FPS), smoky ? PULSE_MS + FAST_LEAVE_MS : 0);
	hideAfter(over + 50);
	return { gone: later(last + 60), done: later(over) };
}

// How long after the pulse starts its ring reaches `far` (1 = the picture's edge): from RING. The cards further
// out than the ring goes (the leaders, the piles at the sides) shake a moment after its last step, as it fades.
function reachMs(far) {
	const step = 1000 / PULSE_FPS;
	if (far <= RING[0]) return 0;
	for (let k = 1; k < RING.length; k++) {
		if (far <= RING[k]) return (k - 1 + (far - RING[k - 1]) / (RING[k] - RING[k - 1])) * step;
	}
	return (RING.length - 1) * step + Math.min(FAR_EXTRA_MS, (far - RING[RING.length - 1]) * 400);
}

// A sacrificed unit fades out, turning violet.
const VIOLET_FADE = [
	{ filter: "none", opacity: 1 },
	{ filter: "brightness(1.3) sepia(0.8) hue-rotate(220deg) saturate(2.4)", opacity: 0.9, offset: 0.3 },
	{ filter: "brightness(1.6) sepia(1) hue-rotate(225deg) saturate(2.6)", opacity: 0 },
];

// A card shakes: a quick jolt away from the pulse and back, dying down (size: how far, in screen pixels).
function shake(card, delay, size) {
	const steps = [0, 1, -0.8, 0.55, -0.35, 0.18, 0].map((part, i) => ({
		translate: `${part * size}px ${(i % 2 ? -0.4 : 0.3) * part * size}px`,
		rotate: `${part * 2.5}deg`,
	}));
	card.animate(steps, { duration: SHAKE_MS, delay: delay, easing: "ease-out", composite: "add" });
}

// Starts downloading a picture of the effects, so it's there when it's needed.
const loaded = new Set();
function preload(file) {
	if (loaded.has(file)) return;
	loaded.add(file);
	new Image().src = `assets/effects/${file}`;
}

function later(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function piece(className) {
	const el = document.createElement("div");
	el.className = className;
	return el;
}
