// PLAYING A CARD: click a card in your hand to pick it up. It rises, and every place it can go glows: its row,
// your opponent's row for a spy, the weather box, the slots beside your rows for the horn, for the decoy each
// unit on your rows (the one you click goes back to your hand), for Possessed and the Old Man each unit on your
// opponent's side (the one you click is their target), for Agile its two rows.
// Click a glowing place to play it there. Click the card again, click anywhere else, or press Esc to put it back.
// The engine decides which places are allowed, so when it isn't your turn nothing glows and the card stays put.
import { getCardData } from "./card-factory.js";
import { ROWS } from "../core/cards.js";
import { ABILITIES, weakestUnits, sleepers, isTargetableUnit } from "../core/abilities.js";
import { isAllowed } from "../core/game.js";
import { playSound, setupHoverSound } from "./audio.js";
import { openWish, isWishing } from "./wish.js";

let picked = null; // the card you picked up, or null
// Where it can go: [{ selector: "#me-close", move: { type: "play", ... } }, ...]. A selector is a CSS selector:
// a zone ("#me-close"), or one card on the board for the decoy ('#me-close .card[data-uid="17"]').
let places = [];
const leaderOverlay = document.getElementById("leader-mode");
const leaderList = document.getElementById("leader-mode-list");

// main.js calls this once. game = the match on screen ({ match, view }, see match-flow.js),
// onMove(move) sends a move to the engine.
export function setupPlayCard(game, onMove) {
	setupHoverSound(document.getElementById("me-hand"));
	document.getElementById("leader-mode-cancel").addEventListener("click", closeLeaderModal);
	document.addEventListener("click", (event) => {
		if (isWishing() || !leaderOverlay.hidden) return; // overlays handle their own clicks
		const place = places.find((p) => event.target.closest(p.selector));
		if (place) {
			putBack();
			onMove(place.move);
			return;
		}
		if (event.target.closest("#me-leader")) {
			putBack();
			openLeaderChoice(game, onMove);
			return;
		}
		const el = event.target.closest("#me-hand .card");
		const card = el ? getCardData(el) : null;
		// The Genie isn't put somewhere: clicking it opens the wish window (js/ui/wish.js).
		const ability = card ? ABILITIES[card.ability] : null;
		if (ability && ability.needsWish) {
			putBack();
			openWish(game, card, onMove);
			return;
		}
		if (card && card !== picked) pickUp(game, card, el);
		else putBack();
	});
	document.addEventListener("keydown", (event) => {
		if (event.key !== "Escape") return;
		if (!leaderOverlay.hidden) closeLeaderModal();
		else if (!isWishing()) putBack();
	});
}

function closeLeaderModal() {
	leaderOverlay.hidden = true;
}

function openLeaderChoice(game, onMove) {
	const match = game.match;
	const seat = game.view.me;
	if (!match || game.busy || match.phase !== "play" || match.turn !== seat || match.choice) return;
	const player = match[seat];
	if (!player.leaderReady || !player.leader) return;
	const leader = player.leader;
	const ability = ABILITIES[leader.ability];
	if (!ability) return;

	document.getElementById("leader-mode-title").textContent = `${leader.name} · ${ability.name}`;
	document.getElementById("leader-mode-text").textContent = ability.description;
	leaderList.replaceChildren();

	if (ability.modes) {
		for (const [modeId, mode] of Object.entries(ability.modes)) {
			const moves = ROWS
				.map((row) => ({ selector: `#op-${row}`, move: { type: "leader", seat: seat, mode: modeId, row: row } }))
				.filter((p) => isAllowed(match, p.move));
			const btn = document.createElement("button");
			btn.className = "wish-option";
			btn.disabled = moves.length === 0;
			const h3 = document.createElement("h3");
			h3.textContent = mode.name;
			const p = document.createElement("p");
			p.textContent = mode.description;
			const span = document.createElement("span");
			span.textContent = "Choose enemy row";
			btn.append(h3, p, span);
			btn.addEventListener("click", (event) => {
				// The click must stop here: on the page (setupPlayCard) it would find no row under it and put the
				// leader back, which takes the rows' highlight off again before you can pick one.
				event.stopPropagation();
				closeLeaderModal();
				picked = leader;
				places = moves;
				for (const place of places) {
					const zone = document.querySelector(place.selector);
					zone.classList.add("target", "affected");
				}
				playSound("card");
			});
			leaderList.append(btn);
		}
	} else {
		const move = { type: "leader", seat: seat };
		const btn = document.createElement("button");
		btn.className = "wish-option";
		btn.disabled = !isAllowed(match, move);
		const h3 = document.createElement("h3");
		h3.textContent = ability.name;
		const p = document.createElement("p");
		p.textContent = ability.description;
		const span = document.createElement("span");
		span.textContent = "Use once per match";
		btn.append(h3, p, span);
		btn.addEventListener("click", () => {
			closeLeaderModal();
			onMove(move);
		});
		leaderList.append(btn);
	}
	leaderOverlay.hidden = false;
	playSound("explaining");
}

function pickUp(game, card, el) {
	putBack(); // one card at a time
	// Only the places the engine allows (your turn, and e.g. not a row that already has a horn).
	const allowed = placesFor(game.match, card, game.view.me).filter((place) => isAllowed(game.match, place.move));
	if (allowed.length === 0) return;
	picked = card;
	places = allowed;
	el.classList.add("picked");
	for (const place of places) document.querySelector(place.selector).classList.add("target");
	showAffectedRows(game.match, card);
	playSound("card");
}

function putBack() {
	const el = document.querySelector("#me-hand .picked");
	if (el) el.classList.remove("picked");
	for (const place of places) document.querySelector(place.selector)?.classList.remove("target", "affected");
	for (const row of document.querySelectorAll(".zone.affected")) row.classList.remove("affected", "clears");
	picked = null;
	places = [];
}

// WHAT A WEATHER CARD WILL DO, shown before you play it (2026-11-16): while it's picked up, the rows it will hit get a
// warning tint, on both sides of the board (weather hits both). Clear Weather: the rows it will free (every row
// that has weather now) get a light tint instead. You still play the card on the weather box. The look:
// css/board.css (.zone.affected).
function showAffectedRows(match, card) {
	const ability = ABILITIES[card.ability];
	let rows = [];
	if (ability && ability.weatherRow) rows = [ability.weatherRow];
	if (ability && ability.clearsWeather) rows = match.weather.map((w) => ABILITIES[w.ability].weatherRow);
	for (const row of rows) {
		for (const place of ["me", "op"]) {
			const zone = document.getElementById(`${place}-${row}`);
			zone.classList.add("affected");
			if (ability.clearsWeather) zone.classList.add("clears");
		}
	}
}

// Every place a card from your hand could go: the zone on the board, and the move that plays it there.
// seat = the seat at the bottom of the screen (yours).
function placesFor(match, card, seat) {
	const ability = ABILITIES[card.ability];
	const move = { type: "play", seat: seat, uid: card.uid };
	if (ability && ability.chooseRow) {
		// The horn: the slot beside each of your rows. The move says which row.
		return ROWS.map((row) => ({ selector: `#me-${row}-special`, move: { ...move, row: row } }));
	}
	if (ability && (ability.rows || ability.targetsOwnRow)) {
		// Agile: its rows. Transformation: all your rows. The move says which row.
		return (ability.rows || ROWS).map((row) => ({ selector: `#me-${row}`, move: { ...move, row: row } }));
	}
	if (ability && ability.targetsOwnUnit) {
		// The decoy: every targetable unit on your rows (not another decoy, not a legendary hero, and not one the Old Man rides).
		return ROWS.flatMap((row) =>
			match[seat].rows[row].filter(isTargetableUnit).map((c) => ({
				selector: `#me-${row} .card[data-uid="${c.uid}"]`,
				move: { ...move, target: c.uid },
			})),
		);
	}
	if (ability && ability.targetsEnemyUnit) {
		// Possessed, the Old Man: every targetable unit on your opponent's allowed rows glows; click one. With none there, your
		// own row glows, and the card is played with nothing to pick.
		const enemy = match[seat === "p1" ? "p2" : "p1"];
		const targets = (ability.enemyRows || ROWS).flatMap((row) =>
			enemy.rows[row]
				.filter((c) => isTargetableUnit(c) && (!ability.canTarget || ability.canTarget(card, c)))
				.map((c) => ({ selector: `#op-${row} .card[data-uid="${c.uid}"]`, move: { ...move, target: c.uid } })),
		);
		return targets.length > 0 ? targets : [{ selector: `#me-${card.row}`, move: move }];
	}
	// Tablet of Destinies: every card on your rows that waits to be activated glows: click the one to wake.
	if (ability && ability.targetsSleeper) {
		return sleepers(match, seat).map((c) => ({
			selector: `#me-${c.row} .card[data-uid="${c.uid}"]`,
			move: { ...move, target: c.uid },
		}));
	}
	// Lured Away (Majnoon): your opponent's weakest unit glows (several, if they tie): click the one you lure over.
	if (ability && ability.luresWeakest) {
		return weakestUnits(match, seat === "p1" ? "p2" : "p1").map((c) => ({
			selector: `#op-${c.row} .card[data-uid="${c.uid}"]`,
			move: { ...move, target: c.uid },
		}));
	}
	// Scorch: any of your rows plays it.
	if (ability && ability.playsAnywhere) return ROWS.map((row) => ({ selector: `#me-${row}`, move: move }));
	if (ability && (ability.weatherRow || ability.clearsWeather)) return [{ selector: "#weather", move: move }];
	const place = ability && ability.goesToOpponent ? "op" : "me"; // a spy goes on your opponent's row
	return [{ selector: `#${place}-${card.row}`, move: move }];
}
