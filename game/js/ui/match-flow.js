// THE MATCH FLOW: what the screen does between moves. The engine (core/game.js) knows the rules; this file shows
// them. After every move it draws the board again (the cards glide to their new places), shows what happened
// (banners), then asks whoever plays next for their move: the coin call, the redraw window, your hand, or the AI.
//
// Two ways to play:
//   against the AI (normal)          you are p1, at the bottom of the screen, and the AI plays p2
//   hot-seat (open index.html?hotseat)   two people share the screen, and the board turns around so that
//                                        whoever plays next sits at the bottom
import { newMatch, applyAction, SEATS } from "../core/game.js";
import { DEFAULT_DECK } from "../core/deck.js";
import { FACTIONS } from "../core/factions.js";
import { ABILITIES, other } from "../core/abilities.js";
import { chooseMove } from "../core/ai.js";
import { renderBoard, sortHand } from "./board.js";
import { takeSnapshot, animateCards, MOVE_MS } from "./animate.js";
import { takeLook, showChanges, loseLife, breakGems } from "./effects.js";
import { takeAbilityLook, readAbilityEffects, playAbilityEffects } from "./ability-effects.js";
import { banner, wait } from "./banner.js";
import { askCoinCall, showCoinResult } from "./coin-toss.js";
import { setupRedraw, showRedraw, hideRedraw } from "./redraw.js";
import { setupEndScreen, showEndScreen, hideEndScreen } from "./end-screen.js";
import { openCardView, showWholePile, chooseCard } from "./card-view.js";
import { playSound, playRowSound } from "./audio.js";

const TURN_BANNER_MS = 900; // "Your turn", "Opponent passed": shorter than the big banners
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
export const game = { match: null, view: { me: "p1", op: "p2" }, busy: false, gm: false };

// What the screen has announced already, so each banner shows once.
let shown = { round: 0, turn: null, results: 0 };

// A Give up that came while the screen was busy: carried out as soon as the screen is free (ready).
let waitingGiveUp = null;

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
	game.busy = false;
	shown = { round: 0, turn: null, results: 0 };
	waitingGiveUp = null;
	hideEndScreen();
	renderBoard(game.match, game.view);
	const call = await askCoinCall(hotseat ? "Player 1: heads or tails?" : "Heads or tails?");
	doMove({ type: "coin", seat: "p1", call: call });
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
	if (action.type === "choose" && match.choice) played = match[action.seat][match.choice.from].find((c) => c.uid === action.uid);
	const before = {
		// Where every card is on the screen before the move, for the animations.
		board: takeSnapshot(board, match, game.view),
		redraw: takeSnapshot(redrawHand, match, game.view),
		// What the scores and the cards' powers say, and each player's lives, for the small effects (effects.js).
		look: takeLook(board),
		// Every card's boost, and who the Old Man rides, for the ability effects (ability-effects.js).
		abilities: takeAbilityLook(match),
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
async function next(action, played, before) {
	game.busy = true;
	const match = game.match;
	if (action.type === "coin") await showCoinResult(match.coin, coinText(match));
	// A unit's sound starts as the card takes off: the row sounds get loud about 0.5 to 0.9 seconds in, so the hit
	// comes around the landing. (A horn has no row, so no sound yet.)
	if (played && played.type === "unit") playRowSound(played.row);
	// A decoy lands on the row of the unit it swapped with (that unit is back in the hand now).
	if (played && action.target) {
		const unit = match[action.seat].hand.find((c) => c.uid === action.target);
		if (unit) playRowSound(unit.row);
	}
	await drawMove(action, before, played);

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
		const winner = match.rounds[match.rounds.length - 1].winner;
		if (winner && !isAI(winner)) playSound("round_win"); // no sound yet for a lost round or a tie
		const [title, text] = roundResult(match);
		breakGems(); // the loser's life gem breaks as the result shows (drawMove got it ready)
		await banner(title, text, undefined, winner ? bannerOf(winner) : null); // undefined: the usual time
	}

	if (match.phase === "matchEnd") return endScreen();
	if (match.choice) return nextChoice();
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
	if (ready()) return; // a Give up was waiting
	const cards = sortHand(match[choice.seat][choice.from].filter((c) => choice.cards.includes(c.uid)));
	chooseCard(`${ABILITIES[choice.ability].name}: choose a card to bring back`, cards, (card) => {
		doMove({ type: "choose", seat: choice.seat, uid: card.uid });
	});
}

// Draws the board again (and the redraw window, after a swap), starts the animations and waits until every card
// has landed.
async function drawMove(action, before, played) {
	const match = game.match;
	renderBoard(match, game.view);
	if (action.type === "redraw") showRedraw(match, game.view.me, redrawTitle(game.view.me));
	// What Possessed and the Old Man did in this move: read now, while every card sits at its new place.
	const events = readAbilityEffects(board, match, before.abilities, played);
	const onBoard = animateCards(board, before.board, match, game.view);
	const inWindow = animateCards(redrawHand, before.redraw, match, game.view);
	const ms = Math.max(onBoard, inWindow);
	// The numbers the move changed tick over as the played card lands (one flight: MOVE_MS), not before.
	// Their effects start at the landing, and the numbers they change wait for them (late).
	const landing = Math.min(ms, MOVE_MS);
	const effects = playAbilityEffects(board, events, landing, before.look.powers);
	showChanges(board, before.look, landing, effects.late);
	// A lost life: the gem stays lit for now, and breaks when the round's result shows (breakGems, in next).
	for (const place of ["me", "op"]) {
		const seat = game.view[place];
		if (match[seat].lives < before.lives[seat]) loseLife(place, match[seat].lives);
	}
	const over = Math.max(ms, effects.ms);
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
	if (!waitingGiveUp) return false;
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
	let title = "Draw";
	let result = "draw";
	if (match.winner && hotseat) {
		title = `${match[match.winner].name} wins`;
		result = "victory";
	} else if (match.winner) {
		result = match.winner === "p1" ? "victory" : "defeat";
		title = result === "victory" ? "Victory" : "Defeat";
	}
	const text = match.gaveUp ? `${match[match.gaveUp].name} gave up` : "";
	showEndScreen(match, game.view, title, text, result);
	game.busy = false;
	waitingGiveUp = null; // the match is over: nothing left to give up
}

// One card of the other player's hand was just shown to `seat` (Reveal, or the Genie's wish for sight). A person
// sees it big right away (it also stays face up in the opponent's hand on the board); if the AI was shown one of
// your cards, a banner names it.
async function cardShown(seat) {
	const uid = game.match[seat].seenCards.at(-1); // the newest one
	const card = game.match[other(seat)].hand.find((c) => c.uid === uid);
	if (!card) return;
	if (isAI(seat)) await banner("Opponent sees one of your cards", card.name, TURN_BANNER_MS, bannerOf(seat));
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
	return !hotseat && seat === "p2";
}

// The sound of a player's turn: "turn_me" for a person at this screen, "turn_op" for the AI.
function turnSound(seat) {
	return isAI(seat) ? "turn_op" : "turn_me";
}

// Words on the screen. Against the AI they talk to you ("Your turn"); hot-seat uses the players' names.
function turnText(seat) {
	if (hotseat) return `${game.match[seat].name}'s turn`;
	return seat === "p1" ? "Your turn" : "Opponent's turn";
}

function goesFirst(seat) {
	if (hotseat) return `${game.match[seat].name} goes first`;
	return seat === "p1" ? "You go first" : "Opponent goes first";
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
