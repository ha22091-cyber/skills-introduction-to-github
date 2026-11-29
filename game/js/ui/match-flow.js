// THE MATCH FLOW: what the screen does between moves. The engine (core/game.js) knows the rules; this file shows
// them. After every move it draws the board again (the cards glide to their new places), shows what happened
// (banners), then asks whoever plays next for their move: the coin call, the redraw window, your hand, or the AI.
//
// Three ways to play:
//   against the AI (normal)          you are p1, at the bottom of the screen, and the AI plays p2
//   hot-seat (open index.html?hotseat)   two people share the screen, and the board turns around so that
//                                        whoever plays next sits at the bottom
//   online (index.html?match=<id>)   two players on two computers (2026-11-22). ui/online-match.js connects and calls
//                                    startOnlineMatch. Your seat (p1 for the host, p2 for the guest) sits at the
//                                    bottom. Your moves are SENT (game.online.send), not carried out: every move,
//                                    yours too, is carried out when it comes back from the database (receiveMove), in
//                                    the database's order, so both screens stay the same (js/net/online.js says why)
import { newMatch, applyAction, isAllowed, waitingFor, SEATS } from "../core/game.js";
import { DEFAULT_DECK } from "../core/deck.js";
import { FACTIONS } from "../core/factions.js";
import { ABILITIES, WISHES, other, choicePile } from "../core/abilities.js";
import { chooseMove } from "../core/ai.js";
import { renderBoard, sortHand } from "./board.js";
import { takeSnapshot, animateCards, MOVE_MS } from "./animate.js";
import { takeLook, showChanges, loseLife, breakGems } from "./effects.js";
import { takeAbilityLook, readAbilityEffects, playAbilityEffects } from "./ability-effects.js";
import { banner, wait } from "./banner.js";
import { wishGranted } from "./genie-magic.js";
import { takeFireLook, crimsonFlame, playEmberBurns } from "./crimson-flame.js";
import { askCoinCall, showCoinResult, showCoinWait, hideCoin } from "./coin-toss.js";
import { setupRedraw, showRedraw, hideRedraw } from "./redraw.js";
import { setupEndScreen, showEndScreen, hideEndScreen } from "./end-screen.js";
import { openCardView, showWholePile, chooseCard } from "./card-view.js";
import { playSound, playRowSound, playFactionMusic, playWeatherSound, stopWeatherSound } from "./audio.js";
import { showWarning } from "./warning.js";

const TURN_BANNER_MS = 900; // "Your turn", "Opponent passed": shorter than the big banners
const WISH_BANNER_MS = 1600; // the Genie's banner: the wish's name, after the pulse
const AI_THINK_MS = 700; // the AI waits a moment before its move, so you can follow what happens

const hotseat = location.search.includes("hotseat");
// Open index.html?abilities to try the sample ability cards right away (see TEST_DECK).
const tryAbilities = location.search.includes("abilities");
const board = document.getElementById("board-screen");
const redrawHand = document.getElementById("redraw-hand");

// The match on screen. match: the state (core/game.js). view: which seat sits where on the screen.
// busy: true while animations and banners run. Moves sent then are ignored (except Give up, see doMove).
// gm: true while a Game Master is logged in in this browser (ui/game-master.js sets it); his next match marks his
// seat as a Game Master (the engine then allows his moves), and he sees the opponent's hand (view.seeAll).
// online: null, or during an online match { seat, send(move), onRound(match), onEnd(match) } (startOnlineMatch).
export const game = { match: null, view: { me: "p1", op: "p2" }, busy: false, gm: false, online: null };

// What the screen has announced already, so each banner shows once.
let shown = { round: 0, turn: null, results: 0 };

// A Give up that came while the screen was busy: carried out as soon as the screen is free (ready).
let waitingGiveUp = null;

// ONLINE: the moves that came back from the database while the screen was busy, carried out one by one as soon as
// it's free (drain). sending: one of your moves is on its way and hasn't come back yet; until it does, your other
// clicks are ignored (a double click would otherwise send the same card twice).
let queue = [];
let sending = false;
const statusBox = document.getElementById("online-status");

// ONLINE, THE SYNC CHECK (2026-11-25): both screens must hold the same match. Each move you send carries a short
// summary of YOUR match ("sync": after how many moves of the log, and what it looked like then). The other screen
// compares it with its own summary at that same point (checks[n] = the summary after n moves of the log). If they
// differ, the screens disagree (e.g. one computer runs an older cards.js) and the player is told, instead of the
// match silently freezing on one side. applied = how many moves of the log this screen has carried out.
let applied = 0;
let checks = [];
let outOfSyncShown = false;

// ONLINE, THE TURN TIMER (2026-11-25, the user's numbers): a player who makes no move for 3 minutes loses. For the
// last 30 seconds the strip at the top counts down on both screens. At 0 the WAITING player's screen sends
// { type: "timeout" } (core/game.js), so the win goes through the log like any move and both screens end the same.
// The clock restarts each time a move of the log is carried out here (and when the page opens: a reload gives the
// other player a fresh 3 minutes).
const TURN_LIMIT_MS = 3 * 60 * 1000;
const COUNTDOWN_MS = 30 * 1000;
let lastMoveAt = 0; // Date.now() when this screen last carried out a move of the log
let clock = null; // the setInterval that checks the time, once a second
let statusText = ""; // what showStatus says (the countdown goes after it)
let timerText = "";

// main.js calls this once.
export function setupMatchFlow() {
	setupRedraw(game, doMove);
	setupEndScreen(startMatch);
	// Right-click a discard pile to go through all its cards in the card view (it starts at the newest).
	showWholePile("me-discard", "Your discard pile", () => game.match[game.view.me].discard);
	showWholePile("op-discard", "Opponent's discard pile", () => game.match[game.view.op].discard);
}

// playerDeck: your deck for this match (from the deck builder). Left out, it reuses whichever deck you last
// played with (DEFAULT_DECK the first time) - so "Play again" on the end screen keeps your deck without the
// deck builder having to call startMatch itself. The opponent (the AI, or Player 2 in hot-seat) always plays
// DEFAULT_DECK's cards for now: only your own deck is choosable until multiplayer picks a deck for the other
// side too.
let currentDeck = DEFAULT_DECK;

// Which AI you face: "hard" or "easy" (core/ai.js: AI_LEVELS), picked at random for each match.
// index.html?ai=easy or ?ai=hard picks one for a test.
let aiLevel = "hard";

// THE TEST DECK for index.html?abilities: the default deck, plus the ability cards left after the clean-up of
// 2026-11-20 (the Old Man, the Desert Strangers and Majnoon), 10 specials at most. Both sides play it: you with no
// faction, the AI as Monsters, so it can also hold the Monsters-only Old Man and use him against you.
const TEST_DECK = {
	name: "Test deck",
	leader: DEFAULT_DECK.leader,
	cards: {
		...DEFAULT_DECK.cards,
		old_man_of_the_sea: 1, desert_stranger: 2,
		majnoon: 1, decoy: 1, sandstorm: 1, rain: 1, genie: 1, clear_weather: 1, water_of_life: 2, tablet_of_destinies: 2,
	},
};

export async function startMatch(playerDeck) {
	if (playerDeck) currentDeck = playerDeck;
	if (tryAbilities && !playerDeck) currentDeck = TEST_DECK;
	const names = hotseat ? { p1: "Player 1", p2: "Player 2" } : { p1: "You", p2: "Opponent" };
	game.match = newMatch({
		p1: { name: names.p1, deck: currentDeck, gm: game.gm }, // you (the bottom player) are p1
		p2: { name: names.p2, deck: opponentDeck(currentDeck) },
	});
	// ...and you're dealt the ability cards: both Desert Strangers with the Water of Life and the Tablet of Destinies to
	// activate them, Majnoon (it lures the opponent's weakest unit), the Old Man, the Genie, a Sandstorm, Clear Weather.
	if (tryAbilities) {
		putOnTop(game.match.p1.deck, [
			"desert_stranger", "desert_stranger", "water_of_life", "tablet_of_destinies", "majnoon",
			"old_man_of_the_sea", "genie", "sandstorm", "clear_weather", "swordsman",
		]);
	}
	// Open index.html?sandstorm to try the weather right away: you're dealt the storm and some ranged units.
	if (location.search.includes("sandstorm")) {
		putOnTop(game.match.p1.deck, ["sandstorm", "archer", "archer", "archer", "roc", "roc"]);
	}
	aiLevel = new URLSearchParams(location.search).get("ai") || (Math.random() < 0.5 ? "easy" : "hard");
	game.view = { me: "p1", op: "p2", seeAll: game.gm };
	playFactionMusic(game.match.p1.faction); // your faction's soundtrack (ui/audio.js)
	game.busy = false;
	shown = { round: 0, turn: null, results: 0 };
	waitingGiveUp = null;
	hideEndScreen();
	renderBoard(game.match, game.view);
	const call = await askCoinCall(hotseat ? "Player 1: heads or tails?" : "Heads or tails?");
	doMove({ type: "coin", seat: "p1", call: call });
}

// AN ONLINE MATCH (ui/online-match.js calls this once the match is loaded).
// setup: { players: { p1: { name, deck, gm }, p2: {...} }, seed, seat (yours), send, onRound, onEnd }.
// past: the moves already in the log (after a reload, or if the other player was quicker): they're carried out at
// once, without animations, and the match goes on from there. So a reload never loses a match.
export function startOnlineMatch(setup, past = []) {
	game.online = { seat: setup.seat, send: setup.send, onRound: setup.onRound, onEnd: setup.onEnd };
	game.match = newMatch(setup.players, setup.seed);
	const match = game.match;
	game.view = { me: setup.seat, op: other(setup.seat), seeAll: match.gm[setup.seat] };
	playFactionMusic(match[setup.seat].faction); // your faction's soundtrack (ui/audio.js)
	game.busy = false;
	queue = [];
	sending = false;
	waitingGiveUp = null;
	checks = [];
	outOfSyncShown = false;
	hideEndScreen();
	past.forEach((move, n) => {
		checks[n] = summaryOf(match);
		if (match.phase === "roundEnd") applyAction(match, { type: "nextRound" });
		if (!applyAction(match, withoutSync(move))) console.warn("A move in the log was refused (skipped):", move);
	});
	applied = past.length;
	checks[applied] = summaryOf(match);
	lastMoveAt = Date.now();
	clearInterval(clock);
	clock = setInterval(tick, 1000);
	// Banners already behind us aren't shown again.
	shown = { round: past.length > 0 ? match.round : 0, turn: match.turn, results: match.rounds.length };
	renderBoard(match, game.view);
	if (match.phase === "coin") return nextCoin();
	whatNext();
}

// ONLINE: a move from the log (the opponent's, or one of yours coming back). It waits its turn in the queue.
export function receiveMove(move) {
	queue.push(move);
	drain();
}

// ONLINE: carries out the next move of the queue, if the screen is free. After its animations, ready() calls this
// again for the next one. At the end of a round the screen first shows the result and clears the board itself
// (nextRound is not in the log: each screen does it), then the queue goes on.
function drain() {
	if (!game.online || game.busy || queue.length === 0 || game.match.phase === "roundEnd") return;
	const move = queue.shift();
	if (move.seat === game.online.seat) sending = false;
	checkSync(move);
	// Both screens refuse the same moves (they have the same match), so skipping one keeps them the same.
	// (carryOut changes the match at once; only its animations come later.)
	const done = carryOut(withoutSync(move));
	applied++;
	checks[applied] = summaryOf(game.match);
	lastMoveAt = Date.now(); // the turn timer starts again
	if (!done) {
		console.warn("A move in the log was refused (skipped):", move);
		drain();
	}
}

// ONLINE: one of your moves goes to the database (it's carried out when it comes back, in drain).
// It carries the sync check: after how many moves of the log you sent it, and what your match looked like then.
function sendMove(action) {
	const online = game.online;
	if (action.seat !== online.seat || game.match.phase === "matchEnd") return false;
	if (action.type !== "giveUp" && (game.busy || sending)) return false;
	if (!isAllowed(game.match, action)) return false;
	sending = true;
	const sync = { at: applied, state: summaryOf(game.match) };
	online
		.send({ ...action, sync })
		// false: nothing was written (the match is over already), so nothing will come back to clear `sending`.
		.then((written) => {
			if (written === false) sending = false;
		})
		.catch((error) => {
			sending = false;
			console.error(error);
			showWarning("Your move wasn't sent", [error.message || String(error), "Check the internet connection and try again."]);
			// The coin call or the card carousel closed when you clicked: open it again, so the match can go on.
			askAgain();
		});
	return true;
}

// ONLINE: a move you clicked didn't go out. Whatever the screen was asking you (the coin, a card to choose, the
// redraw) is asked again. Not while busy: then the screen asks by itself once its animations end.
function askAgain() {
	if (!game.busy && game.match.phase !== "matchEnd") whatNext();
}

// The sync check's short summary of a match: whose turn, the round, the lives, how many cards are where, and the
// random numbers' position (seed) and the next card id (nextUid), which differ at once if the two decks were built
// differently. null at the end of a round: the screens clear the board themselves then (nextRound), not always at
// the same moment, so that point isn't compared.
function summaryOf(match) {
	if (match.phase === "roundEnd") return null;
	// Per player: lives, passed, redraws left, cards in hand / deck / discard, then each row's card count and power.
	const rows = (p) => Object.values(p.rows).map((r) => `${r.length}x${r.reduce((sum, card) => sum + card.power, 0)}`);
	const side = (p) => [p.lives, p.passed ? 1 : 0, p.redrawsLeft, p.hand.length, p.deck.length, p.discard.length, ...rows(p)].join(",");
	const choosing = match.choice ? match.choice.seat : "-";
	return `${match.phase} turn:${match.turn} round:${match.round} seed:${match.seed} uid:${match.nextUid} choice:${choosing} weather:${match.weather.length} p1:${side(match.p1)} p2:${side(match.p2)}`;
}

// A move from the log without its sync check (the engine doesn't need it).
function withoutSync(move) {
	const { sync, ...action } = move;
	return action;
}

// Compares the sender's summary with this screen's summary at the same point of the log. Told once per match.
function checkSync(move) {
	if (!move.sync || outOfSyncShown) return;
	const mine = checks[move.sync.at];
	if (mine == null || move.sync.state == null || mine === move.sync.state) return;
	outOfSyncShown = true;
	console.error("OUT OF SYNC after move", move.sync.at, "\n theirs:", move.sync.state, "\n mine:  ", mine);
	showWarning("The two screens don't agree", [
		"Your match and your opponent's are no longer the same, so a turn may never come.",
		"Both players: press Ctrl+F5 (reload without the cache). The match goes on where it was.",
	]);
}

// ONLINE: a line at the top of the board while you wait for the other player ("Waiting for ... to redraw"),
// and the turn timer's countdown after it.
function showStatus(text) {
	statusText = text;
	const line = [statusText, timerText].filter(Boolean).join(" · ");
	statusBox.textContent = line;
	statusBox.hidden = !line;
}

function showTimer(text) {
	if (text === timerText) return;
	timerText = text;
	showStatus(statusText);
}

// ONLINE, once a second: how long the match has waited for a move. See TURN_LIMIT_MS.
function tick() {
	const match = game.match;
	if (!game.online || match.phase === "matchEnd") return showTimer("");
	const waiting = waitingFor(match);
	const left = TURN_LIMIT_MS - (Date.now() - lastMoveAt);
	if (waiting.length === 0 || left > COUNTDOWN_MS) return showTimer("");
	const me = game.view.me;
	const seconds = Math.max(0, Math.ceil(left / 1000));
	if (waiting.includes(me)) return showTimer(`${seconds} s left to make your move!`);
	const op = waiting[0];
	showTimer(`${match[op].name} has ${seconds} s left, then you win`);
	// Time's up: you claim the win. (Refused while the screen is busy or a move is on its way: tried again next second.)
	if (left <= 0) doMove({ type: "timeout", seat: me });
}

// ONLINE, the coin toss: the host (p1) calls it; the guest watches the coin and waits.
// (The screen stays free meanwhile: the coin's move can come back from the database at any moment.)
function nextCoin() {
	const match = game.match;
	// If the call can't go out, the buttons come back (askAgain): otherwise both players would wait forever.
	if (game.online.seat === "p1") {
		askCoinCall("Heads or tails?").then((call) => doMove({ type: "coin", seat: "p1", call: call }) || askAgain());
	} else showCoinWait(`${match.p1.name} is calling heads or tails...`);
}

// The opponent's deck: the default deck's cards, under the banner of a faction other than yours, picked at
// random each match. So you face another faction's colors, pennant and card backs every time (css/factions.css).
// Its cards are the same neutral ones for now: each faction gets its own cards later.
// Math.random is fine here, it isn't part of the match itself: online, the other player brings their own deck.
// In the ?abilities test, it plays the test deck as Monsters (see TEST_DECK).
function opponentDeck(yourDeck) {
	if (tryAbilities) return { ...TEST_DECK, name: FACTIONS.monsters.name, faction: "monsters" };
	const others = Object.keys(FACTIONS).filter((id) => id !== yourDeck.faction);
	const faction = others[Math.floor(Math.random() * others.length)];
	return { ...DEFAULT_DECK, name: FACTIONS[faction].name, faction: faction };
}

// Moves these cards (by card id, one copy for each time an id is listed) to the top of a deck.
function putOnTop(deck, ids) {
	const top = [];
	for (const id of ids) {
		const card = deck.find((c) => c.id === id && !top.includes(c));
		if (card) top.push(card);
	}
	deck.splice(0, deck.length, ...top, ...deck.filter((c) => !top.includes(c)));
}

// Every move goes through here, from a click or from the AI: the engine carries it out (if it's allowed), then
// next() draws the board again with the cards gliding to their new places, and the match goes on.
export function doMove(action) {
	if (!action) return false;
	// Online, your moves are sent; they're carried out when they come back (receiveMove). nextRound isn't sent.
	if (game.online && action.type !== "nextRound") return sendMove(action);
	return carryOut(action);
}

// Carries out a move on this screen: the engine first, then next() shows it.
function carryOut(action) {
	if (game.busy) {
		// Give up shouldn't be lost, but it can't cut into an animation either: it waits until the screen is free.
		if (action.type === "giveUp") waitingGiveUp = action;
		return false;
	}
	const match = game.match;
	// The card coming into play, looked up before it leaves its pile: next() needs to know its row and ability.
	// A played card comes from the hand; a chosen one (Resurrection) from the pile the choice is made from.
	let played = null;
	if (action.type === "play") played = match[action.seat].hand.find((c) => c.uid === action.uid);
	if (action.type === "choose" && match.choice) played = choicePile(match, match.choice).find((c) => c.uid === action.uid);
	const before = {
		// Where every card is on the screen before the move, for the animations.
		board: takeSnapshot(board, match, game.view),
		redraw: takeSnapshot(redrawHand, match, game.view),
		// What the scores and the cards' powers say, and each player's lives, for the small effects (effects.js).
		look: takeLook(board),
		// Every card's boost, and who the Old Man rides, for the ability effects (ability-effects.js).
		abilities: takeAbilityLook(match),
		// The Red King's Scorching Embers on each row, to spot a row that burns in this move (crimson-flame.js).
		fire: takeFireLook(match),
		lives: { p1: match.p1.lives, p2: match.p2.lives },
		// How many single cards of the other hand each player had been shown (the wish for sight adds one).
		seen: { p1: match.p1.seenCards.length, p2: match.p2.seenCards.length },
		// Who had passed already, to spot a player who passes by themselves (no cards left). A new round
		// starts with nobody passed.
		passed: action.type === "nextRound" ? [] : SEATS.filter((seat) => match[seat].passed),
	};
	if (!applyAction(match, action)) return false;
	next(action, played, before);
	return true;
}

// After a move: draw it (and wait for the cards to land), show what happened, then hand the match to whoever
// plays next. After the coin toss, the coin lands first and the board is drawn after it, so you see the deal.
// A mistake in an animation or a banner must never freeze the match: the move is already in the match (applyAction
// ran), so if showing it fails, the error goes to the Console (F12) and the match simply goes on (whatNext).
// Without this, game.busy stayed true for good: no clicks, and online no more moves from the other player.
async function next(action, played, before) {
	game.busy = true;
	try {
		await showMove(action, played, before);
	} catch (error) {
		console.error("Showing a move failed (the match goes on):", action, error);
	}
	whatNext();
}

async function showMove(action, played, before) {
	const match = game.match;
	if (action.type === "coin") await showCoinResult(match.coin, coinText(match));
	if (action.type === "leader") {
		const leader = match[action.seat].leader;
		const ability = ABILITIES[leader.ability];
		playSound(leader.ability === "crimson_flame" ? "crimson_flame" : "explaining");
		await banner(`${match[action.seat].name}: ${leader.name}`, ability ? ability.name : "", TURN_BANNER_MS, bannerOf(action.seat));
		// The Red King's fire, on BOTH screens (ui/crimson-flame.js): his flames hit the cards where they lie now,
		// before the board is drawn again.
		if (leader.ability === "crimson_flame") await crimsonFlame(board, match, game.view, action, before);
	}
	// A unit's sound starts as the card takes off: the row sounds get loud about 0.5 to 0.9 seconds in, so the hit
	// comes around the landing. (A horn has no row, so no sound yet.)
	if (played && played.type === "unit") playRowSound(played.row);
	// A weather card: its sound (Sandstorm, Rain, Sunstroke); Clear Weather fades it out (ui/audio.js).
	if (played && played.type === "special") playWeatherSound(played.ability);
	// The Genie: the wish is granted on BOTH screens (ui/genie-magic.js). A purple pulse bursts out of the middle of
	// the rows and every card shakes as it passes; the sacrificed units fade out. Then the board is drawn again, and
	// a banner names the wish.
	const genie = played && played.ability === "wish" ? wishGranted(board, action.sacrifice) : null;
	if (genie) await genie.gone;
	// A decoy lands on the row of the unit it swapped with (that unit is back in the hand now).
	if (played && action.target) {
		const unit = match[action.seat].hand.find((c) => c.uid === action.target);
		if (unit) playRowSound(unit.row);
	}
	await drawMove(action, before, played);
	if (genie) {
		const whose = isMine(action.seat) ? "Your wish is granted" : `${match[action.seat].name}'s wish is granted`;
		await banner(WISHES[action.wish].name, whose, WISH_BANNER_MS, bannerOf(action.seat));
	}

	if (action.type === "pass") {
		playSound("pass");
		await banner(`${match[action.seat].name} passed`, "", TURN_BANNER_MS, bannerOf(action.seat));
	}
	// A player whose turn came with no cards left passed by themselves.
	for (const seat of SEATS) {
		const pressedPass = action.type === "pass" && action.seat === seat;
		if (match[seat].passed && !before.passed.includes(seat) && !pressedPass) {
			playSound("pass");
			await banner(`${match[seat].name} passed`, "no cards left", TURN_BANNER_MS, bannerOf(seat));
		}
	}
	// Reveal, or the Genie's wish for sight: one more card of the other hand was shown to whoever made the move.
	if (action.seat && match[action.seat].seenCards.length > before.seen[action.seat]) await cardShown(action.seat);
	if (match.rounds.length > shown.results) {
		shown.results = match.rounds.length;
		stopWeatherSound(); // the round is over, so its weather (and the storm's sound) goes
		const winner = match.rounds[match.rounds.length - 1].winner;
		// Like the reference: a sound when you win a round, another when you lose one (your gem breaks), none for a tie.
		if (winner && isMine(winner)) playSound("round_win");
		else if (winner) playSound("round_lose");
		if (game.online && game.online.onRound) game.online.onRound(match); // the lobby's live games show the scores
		const [title, text] = roundResult(match);
		breakGems(); // the loser's life gem breaks as the result shows (drawMove got it ready)
		await banner(title, text, undefined, winner ? bannerOf(winner) : null); // undefined: the usual time
	}
}

// What the match needs now: the end screen, a choice, the redraw, a turn, or the next round. (Online also the coin,
// when its call has to be asked again.) Most of these wait for banners: if one fails, the screen is freed anyway.
function whatNext() {
	Promise.resolve()
		.then(nextStep)
		.catch((error) => {
			console.error("The next step failed (the screen is freed):", error);
			ready();
		});
}

function nextStep() {
	const match = game.match;
	if (match.phase === "matchEnd") return endScreen();
	if (match.choice) return nextChoice();
	if (match.phase === "coin" && game.online) return nextCoin();
	if (match.phase === "redraw") return nextRedraw();
	if (match.phase === "play") return nextTurn();
	if (match.phase === "roundEnd") return goOn({ type: "nextRound" });
}

// A card must be chosen before the match goes on (Resurrection: a unit from the discard pile). The AI chooses
// by itself; a person gets the big carousel with the cards on offer, and must pick one.
async function nextChoice() {
	const match = game.match;
	const choice = match.choice;
	if (isAI(choice.seat)) {
		await wait(AI_THINK_MS);
		return goOn(chooseMove(match, choice.seat, aiLevel));
	}
	// Online, the opponent chooses on their own screen: wait for their move.
	if (game.online && choice.seat !== game.view.me) {
		showStatus(`${match[choice.seat].name} is choosing a card...`);
		return ready();
	}
	showStatus("");
	if (ready()) return; // a Give up was waiting
	const cards = sortHand(choicePile(match, choice).filter((c) => choice.cards.includes(c.uid)));
	const prompt = choice.owner && choice.owner !== choice.seat
		? `${ABILITIES[choice.ability].name}: choose a card to steal`
		: `${ABILITIES[choice.ability].name}: choose a card to bring back`;
	chooseCard(prompt, cards, (card) => {
		// The carousel has closed: if the choice can't go out, it opens again (else the match would wait forever).
		if (!doMove({ type: "choose", seat: choice.seat, uid: card.uid })) askAgain();
	});
}

// Draws the board again (and the redraw window, after a swap), starts the animations and waits until every card
// has landed.
async function drawMove(action, before, played) {
	const match = game.match;
	renderBoard(match, game.view);
	// (Online, the opponent's swaps don't open your window again.)
	if (action.type === "redraw" && (!game.online || action.seat === game.view.me)) showRedraw(match, game.view.me, redrawTitle(game.view.me));
	// What Possessed and the Old Man did in this move: read now, while every card sits at its new place.
	const events = readAbilityEffects(board, match, before.abilities, played);
	const onBoard = animateCards(board, before.board, match, game.view);
	const inWindow = animateCards(redrawHand, before.redraw, match, game.view);
	const ms = Math.max(onBoard, inWindow);
	// The numbers the move changed tick over as the played card lands (one flight: MOVE_MS), not before.
	// Their effects start at the landing, and the numbers they change wait for them (late).
	const landing = Math.min(ms, MOVE_MS);
	const effects = playAbilityEffects(board, events, landing, before.look.powers);
	// A row under the Red King's Scorching Embers that burnt as the next turn started (ui/crimson-flame.js).
	const burns = playEmberBurns(board, match, game.view, before, landing);
	showChanges(board, before.look, landing, [...effects.late, ...burns.late]);
	// A lost life: the gem stays lit for now, and breaks when the round's result shows (breakGems, in next).
	for (const place of ["me", "op"]) {
		const seat = game.view[place];
		if (match[seat].lives < before.lives[seat]) loseLife(place, match[seat].lives);
	}
	const over = Math.max(ms, effects.ms, burns.ms);
	if (over > 0) await wait(over);
}

// Whose banner it is: that player's faction, and their side of the screen (js/ui/banner.js).
function bannerOf(seat) {
	return { faction: game.match[seat].faction, side: seat === game.view.me ? "me" : "op" };
}

// The screen is free for the next move. If a Give up came while it was busy, it's carried out now, and this
// gives back true (then nothing else should move).
function ready() {
	game.busy = false;
	if (!waitingGiveUp) {
		drain(); // online: the next move that came from the database, if one is waiting
		return false;
	}
	const move = waitingGiveUp;
	waitingGiveUp = null;
	return doMove(move);
}

// Ends the wait and sends the next move itself (the AI's, or nextRound), unless a Give up came first.
function goOn(action) {
	if (ready()) return;
	doMove(action);
}

// The redraw: the AI's seat redraws first, at once. Then the window opens for each person, one at a time.
async function nextRedraw() {
	const match = game.match;
	// Online, both players redraw at the same time, each on their own screen.
	if (game.online) {
		const me = game.view.me;
		if (match[me].redrawsLeft > 0) {
			showStatus("");
			showRedraw(match, me, redrawTitle(me));
		} else {
			hideRedraw();
			showStatus(`Waiting for ${match[game.view.op].name} to redraw...`);
		}
		return ready();
	}
	const ai = SEATS.find((seat) => isAI(seat) && match[seat].redrawsLeft > 0);
	if (ai) return goOn(chooseMove(match, ai, aiLevel));
	const seat = SEATS.find((s) => match[s].redrawsLeft > 0);
	if (seat !== game.view.me) await turnTo(seat);
	showRedraw(match, seat, redrawTitle(seat));
	ready();
}

// A turn: "Round 2" when a round starts, "Your turn" when the turn changes hands. Then the AI moves, or the
// screen waits for your click.
async function nextTurn() {
	const match = game.match;
	hideRedraw();
	// Online, the strip at the top always says whose turn it is while you wait, not only the short banner.
	showStatus(game.online && match.turn !== game.view.me ? `Waiting for ${match[match.turn].name} to play...` : "");
	if (match.round !== shown.round) {
		shown.round = match.round;
		shown.turn = match.turn;
		// Round 1 has its own sound. A later round's banner also says who goes first, so it gets their turn sound.
		playSound(match.round === 1 ? "round1_start" : turnSound(match.turn));
		await banner(`Round ${match.round}`, goesFirst(match.turn));
		if (hotseat && match.turn !== game.view.me) turnAround(match.turn);
	} else if (match.turn !== shown.turn) {
		shown.turn = match.turn;
		if (hotseat) {
			await turnTo(match.turn);
		} else {
			playSound(turnSound(match.turn));
			await banner(turnText(match.turn), "", TURN_BANNER_MS, bannerOf(match.turn));
		}
	}
	if (isAI(match.turn)) {
		await wait(AI_THINK_MS);
		return goOn(chooseMove(match, match.turn, aiLevel));
	}
	ready();
}

function endScreen() {
	const match = game.match;
	hideRedraw();
	showStatus("");
	let title = "Draw";
	let result = "draw";
	if (match.winner && hotseat) {
		title = `${match[match.winner].name} wins`;
		result = "victory";
	} else if (match.winner) {
		result = match.winner === game.view.me ? "victory" : "defeat";
		title = result === "victory" ? "Victory" : "Defeat";
	}
	let text = match.gaveUp ? `${match[match.gaveUp].name} gave up` : "";
	if (match.timedOut) text = `${match[match.timedOut].name} ran out of time`;
	clearInterval(clock); // the turn timer (online)
	showTimer("");
	hideCoin(); // (online, the host may have run out of time before calling the coin)
	showEndScreen(match, game.view, title, text, result);
	game.busy = false;
	waitingGiveUp = null; // the match is over: nothing left to give up
	if (game.online && game.online.onEnd) game.online.onEnd(match); // counts the win or the loss (ui/online-match.js)
}

// One card of the other player's hand was just shown to `seat` (Reveal, or the Genie's wish for sight). A person
// sees it big right away (it also stays face up in the opponent's hand on the board); if the AI was shown one of
// your cards, a banner names it.
async function cardShown(seat) {
	const uid = game.match[seat].seenCards.at(-1); // the newest one
	const card = game.match[other(seat)].hand.find((c) => c.uid === uid);
	if (!card) return;
	if (!isMine(seat)) await banner(`${game.match[seat].name} sees one of your cards`, card.name, TURN_BANNER_MS, bannerOf(seat));
	else openCardView([card], 0, "A card in your opponent's hand");
}

// Hot-seat: a banner for the next player, then the board turns around so they sit at the bottom.
async function turnTo(seat) {
	hideRedraw();
	playSound(turnSound(seat));
	await banner(`${game.match[seat].name}'s turn`, "", TURN_BANNER_MS, bannerOf(seat));
	turnAround(seat);
}

function turnAround(seat) {
	game.view = { me: seat, op: other(seat), seeAll: game.view.seeAll };
	renderBoard(game.match, game.view);
}

function isAI(seat) {
	return !hotseat && !game.online && seat === "p2";
}

// Is this seat played by a person at THIS screen? (Hot-seat: both are. Otherwise: the bottom seat.)
function isMine(seat) {
	return hotseat || seat === game.view.me;
}

// The sound of a player's turn: "turn_me" for a person at this screen, "turn_op" for the other side.
function turnSound(seat) {
	return isMine(seat) ? "turn_me" : "turn_op";
}

// Words on the screen. Against the AI they talk to you ("Your turn"); hot-seat uses the players' names.
function turnText(seat) {
	if (hotseat) return `${game.match[seat].name}'s turn`;
	if (game.online) return seat === game.view.me ? "Your turn" : `${game.match[seat].name}'s turn`;
	return seat === game.view.me ? "Your turn" : "Opponent's turn";
}

function goesFirst(seat) {
	if (hotseat) return `${game.match[seat].name} goes first`;
	if (game.online) return seat === game.view.me ? "You go first" : `${game.match[seat].name} goes first`;
	return seat === game.view.me ? "You go first" : "Opponent goes first";
}

function coinText(match) {
	const side = match.coin === "heads" ? "Heads" : "Tails";
	return `${side}! ${goesFirst(match.firstPlayer)}.`;
}

function redrawTitle(seat) {
	if (hotseat) return `${game.match[seat].name}: choose up to 2 cards to redraw`;
	return "Choose up to 2 cards to redraw";
}

// The last round's result, for its banner: the title, and the score (the bottom player's first).
function roundResult(match) {
	const round = match.rounds[match.rounds.length - 1];
	const score = `${round[game.view.me]} : ${round[game.view.op]}`;
	if (!round.winner) return ["The round is a draw", `${score} · both lose a life`];
	return [`${match[round.winner].name} won the round`, score];
}
