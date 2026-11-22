// ABILITY EFFECTS: what you SEE when Possessed or the Old Man of the Sea does its work.
//   Possessed    a shadow leaves the Qareen for its victim, the victim goes dark and shakes, wisps of its power
//                stream back to the Qareen, and the two numbers change as that happens. Both cards keep a violet mark
//   The Old Man  he leaps from his card onto the victim's back and stays there as a small token. Every squeeze, the
//                token tightens and the card loses 1. When he leaves the board, the token drops off and the power returns
// Like animate.js and effects.js, it works by comparing before and after:
//   1. takeAbilityLook, just before the move: every card's boost, and who the Old Man rides
//   2. the move is carried out and the board is drawn again (board.js calls markCard for every card on a row)
//   3. readAbilityEffects: what changed? (measured before the cards start flying)
//   4. playAbilityEffects: starts the effects, and tells effects.js when each number should change
// It only reads the match.
import { ROWS } from "../core/cards.js";
import { riderOf } from "../core/abilities.js";

const GRIP_MS = 320; // the shadow's way from the Qareen to its victim
const WISPS = 8; // how many wisps of power stream back
const WISP_GAP_MS = 38; // the time between two wisps
const DRAIN_MS = 420; // one wisp's way back
const MOUNT_MS = 520; // the Old Man's leap
const SQUEEZE_MS = 460;
const FLOAT_MS = 950; // how long a floating "-4" stays

// THE MARKS A CARD ON A ROW KEEPS (board.js calls this for each one):
//   ridden      the Old Man sits on it: his token in its corner
//   riding      the Old Man himself, while he rides someone
//   possessed   Possessed took power from it: a dark violet veil
//   empowered   it holds stolen power (the Qareen): a violet glow
export function markCard(el, match, card) {
	const rider = riderOf(match, card);
	if (rider) {
		el.classList.add("ridden");
		el.append(piece("rider-token"));
	}
	if (card.ridesOn && boardCards(match).has(card.ridesOn)) el.classList.add("riding");
	// The boost without what the Old Man squeezed out: what Possessed took (below 0) or gave (above 0).
	const stolen = (card.boost || 0) + (rider ? rider.squeezed || 0 : 0);
	if (stolen < 0) {
		el.classList.add("possessed");
		el.append(piece("possess-mark"));
	}
	if (stolen > 0) {
		el.classList.add("empowered");
		el.append(piece("power-mark"));
	}
}

// Before a move: every card's boost, and for each Old Man on the board: who he rides and how much he has squeezed.
export function takeAbilityLook(match) {
	const boosts = new Map();
	const riders = new Map();
	for (const card of boardCards(match).values()) {
		boosts.set(card.uid, card.boost || 0);
		if (card.ridesOn) riders.set(card.uid, { on: card.ridesOn, squeezed: card.squeezed || 0 });
	}
	return { boosts: boosts, riders: riders };
}

// After the board is drawn again, BEFORE the cards start flying (so every card is measured at its new place).
// Gives back what happened, as a list of events:
//   { kind: "letGo", victim, amount }         the Old Man left: the card he rode gets `amount` back
//   { kind: "mount", rider, victim }          the Old Man climbed on a card
//   { kind: "squeeze", victim, amount }       he squeezed it (amount is below 0)
//   { kind: "possess", from, victim, amount } the card `from` took `amount` from `victim`
// played: the card this move brought into play, if any.
export function readAbilityEffects(board, match, before, played) {
	const cards = boardCards(match);
	const events = [];
	const byOldMan = new Map(); // victim uid -> how much the Old Man changed its boost in this move
	const add = (uid, amount) => byOldMan.set(uid, (byOldMan.get(uid) || 0) + amount);

	for (const [riderUid, was] of before.riders) {
		const rider = cards.get(riderUid);
		if (rider && rider.ridesOn === was.on) continue;
		if (!cards.has(was.on)) continue;
		events.push({ kind: "letGo", victim: was.on, amount: was.squeezed });
		add(was.on, was.squeezed);
	}
	for (const rider of cards.values()) {
		if (!rider.ridesOn || !cards.has(rider.ridesOn)) continue;
		const was = before.riders.get(rider.uid);
		const sameRide = Boolean(was) && was.on === rider.ridesOn;
		if (!sameRide) events.push({ kind: "mount", rider: rider.uid, victim: rider.ridesOn });
		const squeezed = (rider.squeezed || 0) - (sameRide ? was.squeezed : 0);
		if (squeezed > 0) {
			events.push({ kind: "squeeze", victim: rider.ridesOn, amount: -squeezed });
			add(rider.ridesOn, -squeezed);
		}
	}
	if (played && played.ability === "possess" && cards.has(played.uid) && played.boost > 0) {
		for (const card of cards.values()) {
			if (card === played || !before.boosts.has(card.uid)) continue;
			const change = (card.boost || 0) - before.boosts.get(card.uid) - (byOldMan.get(card.uid) || 0);
			if (change !== -played.boost) continue;
			events.push({ kind: "possess", from: played.uid, victim: card.uid, amount: played.boost });
			break;
		}
	}

	// Where everything is, measured from the board's top-left corner.
	const frame = board.getBoundingClientRect();
	const find = (uid) => board.querySelector(`.row-cards .card[data-uid="${uid}"]`);
	const box = (el) => {
		const r = el.getBoundingClientRect();
		return { x: r.left + r.width / 2 - frame.left, y: r.top + r.height / 2 - frame.top, w: r.width, h: r.height };
	};
	const shown = [];
	for (const e of events) {
		e.victimEl = find(e.victim);
		const fromUid = e.kind === "mount" ? e.rider : e.from;
		e.fromEl = fromUid === undefined ? null : find(fromUid);
		if (!e.victimEl || (fromUid !== undefined && !e.fromEl)) continue;
		e.victimAt = box(e.victimEl);
		e.zone = e.victimEl.closest(".row-cards").id;
		if (e.fromEl) {
			e.fromAt = box(e.fromEl);
			e.fromZone = e.fromEl.closest(".row-cards").id;
		}
		const token = e.victimEl.querySelector(".rider-token");
		if (token) e.tokenAt = box(token);
		shown.push(e);
	}
	return shown;
}

// Starts the effects. start: when the played card lands, in ms from now. powers: what each card's power said before
// the move (takeLook in effects.js). Call it BEFORE showChanges: it reads the new numbers off the cards.
// Gives back { late, ms }:
//   late   the number changes that must wait for their effect: { uid, zone, amount, at } (showChanges, effects.js)
//   ms     when the last effect is over, in ms from now (0 when there's none)
export function playAbilityEffects(board, events, start, powers) {
	const px = board.getBoundingClientRect().width / 1920;
	const late = [];
	let end = 0;
	const landed = new Map(); // victim uid -> when the Old Man lands on it in this move

	// A card touched by one effect only: the amount is exactly how far its number moved (it never shows below 0).
	const touches = (uid) => events.filter((e) => e.victim === uid || e.from === uid).length;
	for (const e of events) {
		const old = powers.get(String(e.victim));
		if (!old || touches(e.victim) !== 1) continue;
		const moved = Number(e.victimEl.querySelector(".power-badge").textContent) - Number(old.text);
		if (e.kind === "possess") e.taken = -moved;
		else e.amount = moved;
	}

	const order = ["letGo", "mount", "squeeze", "possess"];
	for (const e of [...events].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))) {
		if (e.kind === "letGo") {
			letGo(board, e, start, px);
			if (e.amount) {
				float(board, e.victimAt, e.amount, start + 200, px);
				late.push({ uid: e.victim, zone: e.zone, amount: e.amount, at: start + 200 });
			}
			end = Math.max(end, start + 650);
		}
		if (e.kind === "mount") {
			mount(board, e, start, px);
			landed.set(e.victim, start + MOUNT_MS);
			end = Math.max(end, start + MOUNT_MS + 300);
		}
		if (e.kind === "squeeze") {
			const at = landed.has(e.victim) ? landed.get(e.victim) + 180 : start;
			squeeze(e, at, px);
			if (e.amount) {
				float(board, e.victimAt, e.amount, at + 150, px);
				late.push({ uid: e.victim, zone: e.zone, amount: e.amount, at: at + 150 });
			}
			end = Math.max(end, at + SQUEEZE_MS);
		}
		if (e.kind === "possess") {
			const taken = e.taken === undefined ? e.amount : e.taken;
			const times = possess(board, e, start, px);
			float(board, e.victimAt, -taken, times.loses, px);
			float(board, e.fromAt, e.amount, times.gains, px);
			late.push({ uid: e.victim, zone: e.zone, amount: -taken, at: times.loses });
			late.push({ uid: e.from, zone: e.fromZone, amount: e.amount, at: times.gains });
			end = Math.max(end, times.over);
		}
	}
	return { late: late, ms: end };
}

// ---------- Possessed ----------

// Gives back when the victim's number drops (loses), when the Qareen's rises (gains), and when it's all over.
function possess(board, e, t, px) {
	const dx = e.victimAt.x - e.fromAt.x;
	const dy = e.victimAt.y - e.fromAt.y;
	const grip = t + GRIP_MS;
	const firstWisp = grip + 80;
	const gains = firstWisp + DRAIN_MS + 100;
	const over = firstWisp + (WISPS - 1) * WISP_GAP_MS + DRAIN_MS + 250;

	// 1. The shadow leaves the Qareen and falls on its victim.
	const shade = effect(board, "fx-shade", e.fromAt, grip + 300);
	shade.animate(
		[
			{ translate: "0 0", scale: 0.4, opacity: 0 },
			{ opacity: 1, scale: 0.9, offset: 0.2 },
			{ translate: `${dx}px ${dy}px`, scale: 1.3, opacity: 0.95, offset: 0.8 },
			{ translate: `${dx}px ${dy}px`, scale: 2.4, opacity: 0 },
		],
		{ duration: GRIP_MS + 200, delay: t, easing: "ease-in", fill: "both" },
	);

	// 2. The victim goes dark and shakes; its violet veil comes on and stays.
	e.victimEl.animate([{ filter: "brightness(1)" }, { filter: "brightness(0.3) saturate(0.3)", offset: 0.25 }, { filter: "brightness(1)" }], {
		duration: 700,
		delay: grip,
	});
	shake(e.victimEl, grip, 520, 4 * px);
	fadeIn(e.victimEl.querySelector(".possess-mark"), grip);

	// 3. Wisps of its power stream back to the Qareen, each on its own curve.
	for (let i = 0; i < WISPS; i++) {
		const from = { x: e.victimAt.x + (spread(i) * e.victimAt.w) / 3, y: e.victimAt.y + (spread(i + 2) * e.victimAt.h) / 3 };
		const wisp = effect(board, "fx-wisp", from, over);
		const wx = e.fromAt.x - from.x;
		const wy = e.fromAt.y - from.y;
		const length = Math.hypot(wx, wy) || 1;
		const bend = (i % 2 === 0 ? 1 : -1) * (30 + 12 * (i % 3)) * px; // how far it swings off the straight line
		const timing = { duration: DRAIN_MS, delay: firstWisp + i * WISP_GAP_MS, fill: "both" };
		wisp.animate(
			[
				{ translate: "0 0", scale: 0.3, opacity: 0 },
				{ scale: 1.2, opacity: 1, offset: 0.2 },
				{ translate: `${wx}px ${wy}px`, scale: 0.5, opacity: 0.9, offset: 0.92 },
				{ translate: `${wx}px ${wy}px`, scale: 0.2, opacity: 0 },
			],
			{ ...timing, easing: "ease-in" },
		);
		wisp.animate(
			[
				{ translate: "0 0", easing: "ease-out" },
				{ translate: `${(-wy / length) * bend}px ${(wx / length) * bend}px`, easing: "ease-in" },
				{ translate: "0 0" },
			],
			{ ...timing, composite: "add" },
		);
	}

	// 4. The Qareen takes it in: a violet flash, and its glow comes on and stays.
	const glow = `0 0 ${6 * px}px ${3 * px}px rgba(214, 170, 255, 0.95), 0 0 ${34 * px}px ${12 * px}px rgba(140, 50, 255, 0.9)`;
	e.fromEl.animate([{ boxShadow: glow, filter: "brightness(1.8) saturate(1.5)", scale: 1.1, offset: 0 }], {
		duration: 520,
		delay: gains,
		easing: "ease-out",
	});
	fadeIn(e.fromEl.querySelector(".power-mark"), gains);
	return { loses: grip + 120, gains: gains, over: over };
}

// ---------- The Old Man ----------

// He leaps from his own card onto the victim's back: a copy of his token flies over in an arc, turning once, and
// the real token (already in the victim's corner) shows when it lands. The victim sags under him.
function mount(board, e, t, px) {
	const token = e.victimEl.querySelector(".rider-token");
	if (!token || !e.tokenAt) return;
	const leaper = effect(board, "fx-rider", e.fromAt, t + MOUNT_MS);
	resize(leaper, e.tokenAt.w);
	const timing = { duration: MOUNT_MS, delay: t, fill: "both" };
	leaper.animate(
		[
			{ translate: "0 0", scale: 0.4, opacity: 0 },
			{ scale: 1.5, opacity: 1, offset: 0.2 },
			{ translate: `${e.tokenAt.x - e.fromAt.x}px ${e.tokenAt.y - e.fromAt.y}px`, scale: 1, opacity: 1 },
		],
		{ ...timing, easing: "ease-in-out" },
	);
	leaper.animate(
		[{ translate: "0 0", easing: "ease-out" }, { translate: `0 ${-80 * px}px`, easing: "ease-in" }, { translate: "0 0" }],
		{ ...timing, composite: "add" },
	);
	leaper.animate([{ rotate: "0deg" }, { rotate: "-360deg" }], timing);

	const lands = t + MOUNT_MS;
	token.animate([{ opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1 }], { duration: 240, delay: lands, easing: "ease-out", fill: "backwards" });
	e.victimEl.animate([{ translate: "0 0" }, { translate: `0 ${6 * px}px` }, { translate: "0 0" }], { duration: 320, delay: lands, composite: "add" });
	e.victimEl.animate([{ filter: "brightness(1)" }, { filter: "brightness(0.65)" }, { filter: "brightness(1)" }], { duration: 320, delay: lands });
}

// A squeeze: the token swells and twists, and the card is pressed thin for a moment.
function squeeze(e, t, px) {
	const token = e.victimEl.querySelector(".rider-token");
	if (token) {
		token.animate(
			[
				{ scale: 1, rotate: "0deg" },
				{ scale: 1.55, rotate: "-16deg", offset: 0.3 },
				{ scale: 1.4, rotate: "13deg", offset: 0.6 },
				{ scale: 1, rotate: "0deg" },
			],
			{ duration: SQUEEZE_MS, delay: t, easing: "ease-in-out" },
		);
	}
	e.victimEl.animate([{ scale: "1 1" }, { scale: "0.88 1.05", offset: 0.35 }, { scale: "0.92 1.03", offset: 0.6 }, { scale: "1 1" }], {
		duration: SQUEEZE_MS,
		delay: t,
		easing: "ease-in-out",
	});
	shake(e.victimEl, t + 60, SQUEEZE_MS - 120, 3 * px);
}

// He lets go: his token tumbles off the card's corner, and the card brightens as its power comes back.
function letGo(board, e, t, px) {
	const size = e.victimAt.w * 0.34;
	const corner = { x: e.victimAt.x + e.victimAt.w / 2 - size * 0.62, y: e.victimAt.y - e.victimAt.h / 2 + size * 0.62 };
	const faller = effect(board, "fx-rider", corner, t + 600);
	resize(faller, size);
	faller.animate(
		[
			{ translate: "0 0", rotate: "0deg", opacity: 1 },
			{ translate: `${26 * px}px ${-22 * px}px`, rotate: "70deg", opacity: 1, offset: 0.35 },
			{ translate: `${52 * px}px ${90 * px}px`, rotate: "220deg", opacity: 0 },
		],
		{ duration: 600, delay: t, easing: "ease-in", fill: "both" },
	);
	e.victimEl.animate([{ filter: "brightness(1.6)", offset: 0 }], { duration: 500, delay: t + 200, easing: "ease-out" });
}

// ---------- Shared pieces ----------

// A floating number over a card: "-4" in red, "+4" in green. It rises and fades.
function float(board, at, amount, delay, px) {
	const text = amount > 0 ? `+${amount}` : `−${-amount}`;
	const el = effect(board, `fx-float ${amount > 0 ? "up" : "down"}`, at, delay + FLOAT_MS, text);
	el.animate(
		[
			{ opacity: 0, translate: "0 0", scale: 0.5 },
			{ opacity: 1, scale: 1.3, offset: 0.18 },
			{ opacity: 1, scale: 1, translate: `0 ${-22 * px}px`, offset: 0.7 },
			{ opacity: 0, scale: 1, translate: `0 ${-48 * px}px` },
		],
		{ duration: FLOAT_MS, delay: delay, easing: "ease-out", fill: "both" },
	);
}

// A quick left-right shake, on top of whatever else moves the card.
function shake(el, delay, duration, far) {
	const steps = [0, -1, 1, -0.8, 0.8, -0.5, 0.5, 0].map((part) => ({ translate: `${part * far}px 0` }));
	el.animate(steps, { duration: duration, delay: delay, composite: "add" });
}

// A mark that was drawn with the card stays hidden until its effect reaches it, then fades in.
function fadeIn(mark, delay) {
	if (mark) mark.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: delay, fill: "backwards" });
}

// An effect's own element, lying over the board with its middle at `at`. It's removed after `life` ms.
function effect(board, className, at, life, text = "") {
	const el = piece(`fx ${className}`);
	el.textContent = text;
	el.style.left = `${at.x}px`;
	el.style.top = `${at.y}px`;
	board.append(el);
	setTimeout(() => el.remove(), life);
	return el;
}

// Gives an effect's element its size, keeping its middle where it is.
function resize(el, size) {
	el.style.width = `${size}px`;
	el.style.height = `${size}px`;
	el.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
}

function piece(className) {
	const el = document.createElement("div");
	el.className = className;
	return el;
}

// A number from -1 to 1 that's different for each i, but the same every time (no Math.random: a replay looks the same).
function spread(i) {
	return Math.sin(i * 2.4 + 0.7);
}

// Every card lying on a row, on both sides: uid -> card.
function boardCards(match) {
	const cards = new Map();
	for (const seat of ["p1", "p2"]) {
		for (const row of ROWS) {
			for (const card of match[seat].rows[row]) cards.set(card.uid, card);
		}
	}
	return cards;
}
