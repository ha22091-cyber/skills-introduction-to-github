// THE MULTIPLAYER LOBBY (index.html #lobby-screen, css/lobby.css). The menu's Multiplayer opens it after Sign in
// (openLobby). It's a screen of the game since 2026-11-27 (before, it was a page of its own, lobby-demo.html), so
// fullscreen stays on.
// Everything is on one screen (docs/multiplayer-plan.md): the open games in the middle, the leaderboard on the
// right, your deck and "Host a match" at the bottom.
// Your deck's box opens a second view, THE DECK SCREEN, used BEFORE a match: choose your faction (each one has its
// own deck), add or remove cards (the collection on the left, the deck on the right, like the deck builder), then
// "Save and back to the lobby" (refused while the deck breaks a rule) or Cancel (nothing changes).
// WATCH A GAME (bottom right, or the W key): the middle panel shows the LIVE GAMES instead, the matches being played.
// Watch opens THE WATCH SCREEN: the match move by move, with BOTH hands face up (a viewer sees what neither player
// can).
// EVERYTHING IS REAL (Firebase, js/net/online.js): the open games, the live games and their moves, the players
// online, the leaderboard, your record. Host a match: your game shows up for everyone; when someone joins, both
// players go to the match (index.html?match=<id>, the game's own board; its end screen comes back here with
// index.html?lobby). Your decks are kept in this browser.
// OPENING AND LEAVING (the bottom of this file): opening starts listening to the database and says "I'm online";
// leaving (Back, Sign out) cancels your waiting game, stops listening and says "I'm gone".
import { CARDS, ROWS } from "../core/cards.js";
import { FACTIONS } from "../core/factions.js";
import { starterDeck, checkDeck, MIN_UNITS, MAX_SPECIALS } from "../core/deck.js";
import { newMatch, applyAction, isAllowed, rowScore, totalScore, SEATS } from "../core/game.js";
import { powerOf, weatherOn, choicePile } from "../core/abilities.js";
import { createCardElement } from "./card-factory.js";
import { sortHand } from "./board.js";
import { markCard } from "./ability-effects.js";
import { playSound, playRowSound } from "./audio.js";
import { showScreen } from "./screens.js";

const FACTION_IDS = Object.keys(FACTIONS);

// YOU: your account (Firebase, js/net/accounts.js): set by signInGate, at the end. Everything else on this screen
// comes from the database too (js/net/online.js), once you're signed in.
const ME = { uid: "", name: "", wins: 0, losses: 0, rank: "–" };
let net = null; // js/net/online.js, loaded by signInGate
let accounts = null; // js/net/accounts.js

// TIMES, in milliseconds.
const LEAVE_MS = 1000; // a game that was joined or cancelled takes this long to leave the list (the row-out animation)
const COUNTDOWN = 3; // "Starting in 3, 2, 1"
const REFRESH_MS = 60 * 1000; // the leaderboard, your record and the counts are asked for again this often
const MATCH_PAGE = "index.html"; // the online match: index.html?match=<id>, the game's own board

const lobby = document.getElementById("lobby");
const list = document.getElementById("games-list");
const hostButton = document.getElementById("host-button");
const waiting = document.getElementById("waiting");

const games = new Map(); // match id -> { id, host, wins, faction, cards, since, mine, leaving, el }: the open games
let myFaction = "arabs";
let hosting = null; // { id, game, heartbeat, stop } while you wait for an opponent
let joining = false;
let starting = false; // "Opponent found!": on the way to the match
const liveGames = new Map(); // match id -> { id, a, b, data, viewers, since, leaving, el }: matches being played
let view = "open"; // which list the middle panel shows: "open" games or "live" games
let watching = null; // { game, match, queue, idle, stop } while you watch a match (the watch screen)

// ---------- Small helpers ----------

function clock(ms) {
	const seconds = Math.max(0, Math.floor(ms / 1000));
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// EVERY FACTION'S DECK, as saved: faction id -> { leader, cards: card id -> copies }. Each one starts as that
// faction's starter deck. They're kept in this browser (localStorage), with the faction you play, so they're
// still there after a match. A saved deck that no longer fits the cards (cards.js changed) starts over.
const DECKS_KEY = "aom-lobby-decks";
let savedDecks = {};
for (const faction of FACTION_IDS) {
	const starter = starterDeck(faction);
	savedDecks[faction] = { leader: starter.leader, cards: { ...starter.cards } };
}
try {
	const kept = JSON.parse(localStorage.getItem(DECKS_KEY));
	if (kept && FACTIONS[kept.faction]) myFaction = kept.faction;
	for (const faction of FACTION_IDS) {
		const deck = kept && kept.decks && kept.decks[faction];
		if (deck && checkDeck({ name: "", faction, leader: deck.leader, cards: deck.cards }).length === 0) savedDecks[faction] = deck;
	}
} catch {
	// nothing kept yet (or the browser doesn't allow it): the starter decks
}

function keepDecks() {
	try {
		localStorage.setItem(DECKS_KEY, JSON.stringify({ faction: myFaction, decks: savedDecks }));
	} catch {
		// the decks just won't be remembered
	}
}

// The deck you bring to a match, as a deck list (the match stores it, both screens build it with core/deck.js).
function myDeckList() {
	return { name: FACTIONS[myFaction].name, faction: myFaction, leader: savedDecks[myFaction].leader, cards: savedDecks[myFaction].cards };
}

// A deck's numbers. deck: one of savedDecks (the default), or a deck being edited.
function deckStats(faction, deck = savedDecks[faction]) {
	const stats = { leader: deck.leader, cards: deck.cards, total: 0, units: 0, specials: 0, strength: 0 };
	for (const [id, copies] of Object.entries(deck.cards)) {
		if (copies <= 0 || !CARDS[id]) continue;
		stats.total += copies;
		if (CARDS[id].type === "unit") {
			stats.units += copies;
			stats.strength += CARDS[id].power * copies;
		} else {
			stats.specials += copies;
		}
	}
	return stats;
}

// How many cards a deck list has (for the open games list).
const cardsIn = (deck) => Object.values(deck.cards || {}).reduce((sum, copies) => sum + copies, 0);
const factionOf = (deck) => (FACTIONS[deck.faction] ? deck.faction : "neutral");

function element(tag, className, text = "") {
	const el = document.createElement(tag);
	el.className = className;
	el.textContent = text;
	return el;
}

function toast(text) {
	const box = document.getElementById("lobby-toast");
	box.textContent = text;
	box.hidden = false;
	clearTimeout(toast.timer);
	toast.timer = setTimeout(() => (box.hidden = true), 2600);
}

// ---------- The open games ----------

function gameRow(game) {
	const row = element("div", "game-row");
	row.dataset.faction = game.faction;
	if (game.mine) row.classList.add("mine");

	const host = element("span", "host");
	host.append(element("b", "", game.host), element("small", "", game.mine ? "Your game" : `${game.wins} wins`));
	const faction = element("span", "faction");
	faction.append(element("span", "faction-pennant"), FACTIONS[game.faction] ? FACTIONS[game.faction].name : "Neutral");
	const action = element("span", "action");
	if (game.mine) {
		action.append(element("span", "tag", "Waiting..."));
	} else {
		const join = element("button", "line-button join", "Join");
		join.addEventListener("click", () => joinGame(game));
		action.append(join);
	}
	row.append(element("span", "avatar", game.host[0]), host, faction, element("span", "deck-size", `${game.cards} cards`), element("span", "since"), action);
	return row;
}

// A new game in the list: at the top (under your own, if you're hosting).
function addGame(data) {
	const game = { leaving: false, ...data };
	game.el = gameRow(game);
	games.set(game.id, game);
	const mine = [...games.values()].find((g) => g.mine && g !== game);
	if (!game.mine && mine) mine.el.after(game.el);
	else list.prepend(game.el);
	updateTimes();
	updateList();
	return game;
}

// A game leaves the list: someone joined it (text: "Joined by NightRoc"), or its host cancelled.
function removeGame(game, text) {
	if (game.leaving) return;
	game.leaving = true;
	game.el.querySelector(".action").replaceChildren(element("span", "tag joined", text));
	game.el.classList.add("leaving");
	setTimeout(() => {
		game.el.remove();
		if (games.get(game.id) === game) games.delete(game.id);
		updateList();
	}, LEAVE_MS);
	updateList();
}

// The count at the top of the panel, and the empty messages. The count is about the list on show.
function updateList() {
	const open = [...games.values()].filter((game) => !game.leaving).length;
	const live = [...liveGames.values()].filter((game) => !game.leaving).length;
	const count = document.getElementById("games-count");
	if (view === "live") count.textContent = live === 0 ? "No matches" : live === 1 ? "1 match being played" : `${live} matches being played`;
	else count.textContent = open === 0 ? "Nobody is waiting" : open === 1 ? "1 player waiting" : `${open} players waiting`;
	document.getElementById("games-empty").hidden = open > 0;
	document.getElementById("live-empty").hidden = live > 0;
	document.getElementById("live-count").textContent = live === 1 ? "1 match live" : `${live} matches live`;
}

// How long each game (and you) has been waiting, and each match has been going.
function updateTimes() {
	for (const game of games.values()) {
		game.el.querySelector(".since").textContent = clock(Date.now() - game.since);
	}
	if (hosting && hosting.game) document.getElementById("waiting-time").textContent = clock(Date.now() - hosting.game.since);
	for (const game of liveGames.values()) {
		game.el.querySelector(".live-time").textContent = clock(Date.now() - game.since);
	}
	if (watching) document.getElementById("watch-clock").textContent = clock(Date.now() - watching.game.since);
}

// THE LISTS, LIVE: the database sends every waiting and playing match now, and again on every change
// (net.watchLobby). This puts the screen in line with it: new games come in, joined or cancelled ones leave,
// a joined one moves to the live games, a finished one leaves those.
// A waiting game whose host hasn't said "still here" for a while (a closed tab) is left out, and so is a match
// with no move for a long time (both players left).
function onLobby(all) {
	if (!visit) return; // an answer that came after you left the lobby
	const now = Date.now();
	const open = all.filter((m) => m.status === "waiting" && now - (net.ms(m.lastSeen) || now) < net.WAITING_GONE_MS);
	const playing = all.filter((m) => m.status === "playing" && now - (net.ms(m.lastMoveAt) || now) < net.PLAYING_GONE_MS);

	for (const m of open) {
		if (games.has(m.id)) continue;
		// Your own waiting game from before (a reload while hosting): it's cancelled. (Not the one being made now.)
		if (m.host.uid === ME.uid && !(hosting && (!hosting.id || hosting.id === m.id))) {
			net.cancelGame(m.id).catch(console.error);
			continue;
		}
		addGame({
			id: m.id,
			host: m.host.nickname,
			wins: m.host.wins || 0,
			faction: factionOf(m.host.deck),
			cards: cardsIn(m.host.deck),
			since: net.ms(m.createdAt) || now,
			mine: m.host.uid === ME.uid,
		});
	}
	for (const game of games.values()) {
		if (game.leaving || open.some((m) => m.id === game.id)) continue;
		const joined = playing.find((m) => m.id === game.id);
		removeGame(game, joined ? `Joined by ${joined.guest.nickname}` : "Cancelled");
	}

	for (const m of playing) {
		const game = liveGames.get(m.id);
		if (game) {
			game.data = m;
			updateLiveRow(game);
		} else {
			addLiveGame(m);
		}
	}
	for (const game of liveGames.values()) {
		if (game.leaving || playing.some((m) => m.id === game.id)) continue;
		removeLiveGame(game, "Over");
	}
	updateList();
}

// ---------- Joining and hosting ----------

async function joinGame(game) {
	if (hosting || joining || starting || game.leaving || game.mine) return;
	joining = true;
	lobby.classList.add("busy");
	playSound("menu_buy");
	const button = game.el.querySelector(".join");
	button.textContent = "Joining...";
	button.classList.add("joining");
	try {
		await net.joinGame(game.id, playerNow(), myDeckList());
	} catch (error) {
		playSound("discard");
		toast(error.message || "Couldn't join this game.");
		button.textContent = "Join";
		button.classList.remove("joining");
		backToLobby();
		return;
	}
	removeGame(game, "Joined by you");
	opponentFound(game.id, { name: game.host, faction: game.faction });
}

async function hostGame() {
	if (hosting || joining || starting) return;
	playSound("menu_buy");
	hosting = { id: null, game: null, heartbeat: null, stop: null };
	lobby.classList.add("busy");
	hostButton.hidden = true;
	waiting.hidden = false;
	document.getElementById("waiting-time").textContent = "0:00";
	let id;
	try {
		id = await net.hostGame(playerNow(), myDeckList());
	} catch (error) {
		toast(`Couldn't host: ${error.message}`);
		return backToLobby();
	}
	if (!hosting) return net.cancelGame(id).catch(() => {}); // Cancel was clicked while it was being made
	hosting.id = id;
	list.scrollTop = 0;
	// "Still here", every minute: otherwise the game disappears from everyone's list after a while.
	hosting.heartbeat = setInterval(() => net.stillWaiting(id).catch(console.error), net.HEARTBEAT_MS);
	// Your own match: when someone joins, it says "playing", with who.
	hosting.stop = net.watchMatch(id, (match) => {
		if (!hosting || hosting.id !== id || !match || match.status !== "playing") return;
		const guest = match.guest;
		stopHosting();
		opponentFound(id, { name: guest.nickname, faction: factionOf(guest.deck) });
	});
	// The list shows your game as soon as the database has it (onLobby).
	hosting.game = { since: Date.now() };
}

function stopHosting() {
	if (!hosting) return;
	clearInterval(hosting.heartbeat);
	if (hosting.stop) hosting.stop();
	hosting = null;
}

function cancelHosting() {
	if (!hosting || starting) return;
	playSound("discard");
	const id = hosting.id;
	stopHosting();
	if (id) net.cancelGame(id).catch(console.error); // it leaves everyone's list (onLobby says "Cancelled")
	backToLobby();
}

function backToLobby() {
	stopHosting();
	joining = false;
	lobby.classList.remove("busy");
	hostButton.hidden = false;
	waiting.hidden = true;
}

// THE OPPONENT IS FOUND: both players, a countdown, then the match (the game's board, index.html?match=<id>).
function opponentFound(id, opponent) {
	starting = true;
	playSound("round1_start");
	fillSide("found-you", ME.name, myFaction);
	fillSide("found-them", opponent.name, opponent.faction);
	const text = document.getElementById("found-text");
	document.getElementById("found").hidden = false;
	let left = COUNTDOWN;
	const count = () => {
		if (left > 0) {
			text.textContent = `The match starts in ${left}...`;
			left--;
			setTimeout(count, 1000);
			return;
		}
		text.textContent = "Here we go!";
		location.href = new URL(`${MATCH_PAGE}?match=${encodeURIComponent(id)}`, document.baseURI).href;
	};
	count();
}

function fillSide(id, name, faction) {
	const side = document.getElementById(id);
	side.dataset.faction = faction;
	side.querySelector("b").textContent = name;
	side.querySelector("small").textContent = FACTIONS[faction] ? FACTIONS[faction].name : "Neutral";
}

// ---------- The live games ----------
// The matches being played right now (status "playing" in the database). Watch replays one move by move from its
// log, with the game's engine, like the players' screens do (docs/multiplayer-plan.md).

function addLiveGame(data) {
	const game = {
		id: data.id,
		a: { name: data.host.nickname, faction: factionOf(data.host.deck) },
		b: { name: data.guest.nickname, faction: factionOf(data.guest.deck) },
		data,
		viewers: 0,
		since: net.ms(data.startedAt) || Date.now(),
		leaving: false,
	};
	game.el = liveRow(game);
	liveGames.set(game.id, game);
	document.getElementById("live-list").prepend(game.el);
	updateLiveRow(game);
	updateTimes();
	updateList();
	return game;
}

function liveRow(game) {
	const row = element("div", "game-row live-row");
	row.dataset.faction = game.a.faction;
	const duo = element("span", "duo");
	const players = element("span", "players");
	for (const [i, player] of [game.a, game.b].entries()) {
		const avatar = element("span", "avatar", player.name[0]);
		avatar.dataset.faction = player.faction;
		duo.append(avatar);
		const who = element("span", "who");
		who.dataset.faction = player.faction;
		who.append(element("span", "faction-pennant"), element("b", "", player.name));
		if (i === 1) players.append(element("i", "", "vs"));
		players.append(who);
	}
	const action = element("span", "action");
	const watch = element("button", "line-button watch", "Watch");
	watch.addEventListener("click", () => watchGame(game));
	action.append(watch);
	row.append(duo, players, element("span", "round"), element("span", "won"), element("span", "viewers"), element("span", "live-time"), action);
	return row;
}

// A live game's row: its round, the rounds each player has won (the host's screen writes the rounds' scores),
// and how many people watch it. Your own match (you're one of its players) has no Watch button.
function updateLiveRow(game) {
	const rounds = game.data.rounds || [];
	const won = (seat) => rounds.filter((round) => round.winner === seat).length;
	game.el.querySelector(".round").textContent = `Round ${Math.min(rounds.length + 1, 3)}`;
	game.el.querySelector(".won").textContent = `${won("p1")} – ${won("p2")}`;
	game.el.querySelector(".viewers").textContent = `👁 ${game.viewers}`;
	const mine = (game.data.players || []).includes(ME.uid);
	const action = game.el.querySelector(".action");
	if (mine && !action.querySelector(".back-in")) {
		const back = element("button", "line-button watch back-in", "Back in");
		back.addEventListener("click", () => (location.href = new URL(`${MATCH_PAGE}?match=${encodeURIComponent(game.id)}`, document.baseURI).href));
		action.replaceChildren(back);
	}
}

// A live game leaves the list (it's over).
function removeLiveGame(game, text) {
	if (game.leaving) return;
	game.leaving = true;
	game.el.querySelector(".action").replaceChildren(element("span", "tag joined", text));
	game.el.classList.add("leaving");
	setTimeout(() => {
		game.el.remove();
		if (liveGames.get(game.id) === game) liveGames.delete(game.id);
		updateList();
	}, LEAVE_MS);
	updateList();
}

// The middle panel: the open games, or the live games. The button at the bottom right switches.
function showView(next) {
	view = next;
	document.getElementById("games").classList.toggle("live", view === "live");
	document.getElementById("games-title").textContent = view === "live" ? "Live games" : "Open games";
	document.getElementById("watch-label").textContent = view === "live" ? "Back to open games" : "Watch a game";
	document.getElementById("watch-button").classList.toggle("on", view === "live");
	updateList();
	if (view === "live") countViewers();
}

function toggleView() {
	if (hosting || joining || starting) return;
	playSound("card");
	showView(view === "live" ? "open" : "live");
}

// ---------- The watch screen ----------
// You watch one live game: its match is built from the database (both decks and the seed, like the players'
// screens), the moves so far are carried out at once, then each new move is shown as it comes, a little apart.
// You see both hands face up (only a viewer can). The top player is p2 (the guest), the bottom player p1 (the
// host). Leaving doesn't stop the match.

const MOVE_GAP_MS = 1300; // at least this long between two moves on the screen
const PICK_MS = 550; // the card a player is about to play rises out of their hand for this long
const ROUND_BANNER_MS = 2600; // a round's result stays on the screen this long
const PLACES = { top: "p2", bottom: "p1" };
const ROW_NAMES = { close: "Close", ranged: "Ranged", siege: "Siege" };

const watchScreen = document.getElementById("watch");
const lanes = { top: {}, bottom: {} }; // place -> row (or "hand") -> its lane element

// The board's 8 lanes, made once: top hand, siege, ranged, close, the gold line, close, ranged, siege, bottom hand.
function buildBoard() {
	const board = document.getElementById("watch-board");
	const order = { top: ["hand", "siege", "ranged", "close"], bottom: ["close", "ranged", "siege", "hand"] };
	for (const place of ["top", "bottom"]) {
		if (place === "bottom") board.append(element("div", "board-middle"));
		for (const row of order[place]) {
			const lane = element("div", row === "hand" ? "lane hand" : "lane");
			if (row === "hand") {
				const label = element("span", "lane-label");
				label.append(element("b", "", "👁 Hand"), element("small", ""));
				lane.append(label, element("div", "lane-cards"));
			} else {
				const score = element("span", "lane-score");
				score.append(element("b", ""), element("small", "", ROW_NAMES[row]));
				lane.append(score, element("span", "lane-horn"), element("div", "lane-cards"));
			}
			lanes[place][row] = lane;
			board.append(lane);
		}
	}
}

async function watchGame(game) {
	if (hosting || joining || starting || game.leaving || watching) return;
	const data = game.data;
	const gm = await net.gameMasters(data).catch(() => ({ p1: false, p2: false }));
	let match;
	try {
		match = newMatch(
			{
				p1: { name: data.host.nickname, deck: data.host.deck, gm: gm.p1 },
				p2: { name: data.guest.nickname, deck: data.guest.deck, gm: gm.p2 },
			},
			data.seed
		);
	} catch (error) {
		return toast(`This match can't be shown: ${error.message}`);
	}
	const session = { game, match, queue: [], idle: false, applied: 0, stop: null, started: false };
	watching = session;
	playSound("explaining");
	lobby.hidden = true;
	watchScreen.hidden = false;
	document.getElementById("watch-name-a").textContent = game.a.name;
	document.getElementById("watch-name-b").textContent = game.b.name;
	document.getElementById("watch-log").replaceChildren();
	document.getElementById("watch-banner").hidden = true;
	document.getElementById("watch-viewers").textContent = game.viewers;
	net.here(ME.name, game.id).catch(console.error); // you count as one of its viewers
	updateTimes();

	session.stop = net.watchMoves(game.id, (moves) => {
		if (watching !== session) return;
		if (!session.started) {
			// The moves so far: carried out at once, without showing them one by one.
			session.started = true;
			for (const { move } of moves) {
				if (match.phase === "roundEnd") applyAction(match, { type: "nextRound" });
				applyAction(match, move);
			}
			session.applied = moves.length;
			if (match.phase === "roundEnd") applyAction(match, { type: "nextRound" });
			const what = match.phase === "coin" ? "The coin toss is next." : match.phase === "redraw" ? "The players are redrawing." : `Round ${match.round} is being played.`;
			note(`You're watching. ${what}`);
			showWatch();
			if (match.phase === "matchEnd") return matchOver(session);
			session.idle = true;
			return;
		}
		for (; session.applied < moves.length; session.applied++) session.queue.push(moves[session.applied].move);
		if (session.idle) {
			session.idle = false;
			watchStep(session);
		}
	}, (error) => toast(`The connection to this match was lost: ${error.message}`));
}

function leaveWatch() {
	if (!watching) return;
	const session = watching;
	watching = null; // the next watchStep sees this and stops
	if (session.stop) session.stop();
	net.here(ME.name).catch(console.error); // not watching anymore
	playSound("discard");
	watchScreen.hidden = true;
	lobby.hidden = false;
	countViewers();
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// The next move of the watched match, from the log. No move waiting: it rests until one comes.
async function watchStep(session) {
	if (watching !== session) return;
	const match = session.match;
	const move = session.queue.shift();
	if (!move) {
		session.idle = true;
		return;
	}
	// A move refused by the engine is refused on the players' screens too: skip it, like they do.
	if (match.phase === "roundEnd") applyAction(match, { type: "nextRound" });
	if (!isAllowed(match, move)) return watchStep(session);

	// The card about to be played rises out of the hand first, so you can see what's coming.
	if (move.type === "play") {
		const place = move.seat === PLACES.top ? "top" : "bottom";
		const el = lanes[place].hand.querySelector(`.card[data-uid="${move.uid}"]`);
		if (el) el.classList.add("choosing");
		await wait(PICK_MS);
		if (watching !== session) return;
	}

	const text = describe(match, move);
	const played = move.type === "play" ? match[move.seat].hand.find((card) => card.uid === move.uid) : null;
	const before = new Set(boardUids(match));
	const roundsBefore = match.rounds.length;
	applyAction(match, move);

	if (move.type === "pass") playSound("pass");
	else if (played && played.type === "unit") playRowSound(played.row);
	else if (played) playSound("card");
	if (text) log(text, match[move.seat].faction);
	showWatch(before);

	if (match.phase === "matchEnd" && match.rounds.length === roundsBefore) return matchOver(session); // someone gave up
	// The round is over: its result, then the next round (or the match's result).
	if (match.rounds.length > roundsBefore) {
		const round = match.rounds[match.rounds.length - 1];
		const who = round.winner ? `${match[round.winner].name} wins round ${roundsBefore + 1}` : `Round ${roundsBefore + 1}: a draw`;
		note(`${who}, ${round.p1} – ${round.p2}.`);
		if (match.phase === "matchEnd") return matchOver(session);
		playSound("round_win");
		banner(who, `${match.p1.name} ${round.p1} – ${round.p2} ${match.p2.name}`);
		await wait(ROUND_BANNER_MS);
		if (watching !== session) return;
		document.getElementById("watch-banner").hidden = true;
		applyAction(match, { type: "nextRound" });
		note(`Round ${match.round} starts.`);
		showWatch();
	}
	setTimeout(() => watchStep(session), MOVE_GAP_MS);
}

function matchOver(session) {
	const match = session.match;
	playSound("round_win");
	let title = match.winner ? `${match[match.winner].name} wins the match!` : "The match is a draw!";
	if (match.gaveUp) title = `${match[match.gaveUp].name} gave up: ${match[match.winner].name} wins!`;
	if (match.timedOut) title = `${match[match.timedOut].name} ran out of time: ${match[match.winner].name} wins!`;
	const rounds = match.rounds.map((round, i) => `Round ${i + 1}: ${round.p1} – ${round.p2}`).join(" · ");
	const back = element("button", "line-button", "Back to the live games");
	back.addEventListener("click", leaveWatch);
	banner(title, rounds, [back]);
}

function banner(title, text, buttons = []) {
	document.getElementById("watch-banner-title").textContent = title;
	document.getElementById("watch-banner-text").textContent = text;
	document.getElementById("watch-banner-buttons").replaceChildren(...buttons);
	document.getElementById("watch-banner").hidden = false;
}

// A move in words, for the list of moves (said before the move happens: the card is still in the hand).
function describe(match, move) {
	const name = match[move.seat] ? match[move.seat].name : "";
	if (move.type === "pass") return `${name} passed.`;
	if (move.type === "leader") return `${name} used ${match[move.seat].leader.name}.`;
	if (move.type === "giveUp") return `${name} gave up.`;
	if (move.type === "timeout") return `${match[move.seat === "p1" ? "p2" : "p1"].name} ran out of time.`;
	if (move.type === "coin") return `${name} called ${move.call}.`;
	if (move.type === "redraw") return `${name} swapped a card.`;
	if (move.type === "keepHand") return `${name} is ready.`;
	if (move.type === "play") {
		const card = match[move.seat].hand.find((c) => c.uid === move.uid);
		if (!card) return "";
		if (card.type !== "unit") return `${name} played ${card.name}.`;
		return `${name} played ${card.name} (${card.power}) on the ${(move.row || card.row)} row.`;
	}
	if (move.type === "choose") {
		const choice = match.choice;
		const card = choice && choicePile(match, choice).find((c) => c.uid === move.uid);
		return card ? `${name} ${choice.owner && choice.owner !== choice.seat ? "stole" : "brought back"} ${card.name}.` : "";
	}
	if (move.type === "gm") return `${name} used a Game Master power.`;
	return "";
}

function log(text, faction) {
	const entry = element("li", "", text);
	entry.dataset.faction = faction;
	document.getElementById("watch-log").prepend(entry);
}

function note(text) {
	document.getElementById("watch-log").prepend(element("li", "note", text));
}

// The uids of every card on both sides' rows: a card that wasn't there before a move just landed.
function boardUids(match) {
	return SEATS.flatMap((seat) => ROWS.flatMap((row) => match[seat].rows[row].map((card) => card.uid)));
}

// Draws the watched match: both players, their rows, their hands (face up), the weather.
// before: the uids on the board before the last move; the new ones land with a little animation.
function showWatch(before = null) {
	const match = watching.match;
	for (const [place, seat] of Object.entries(PLACES)) {
		const player = match[seat];
		for (const row of ROWS) {
			const lane = lanes[place][row];
			lane.querySelector(".lane-score b").textContent = rowScore(match, seat, row);
			const weather = weatherOn(match, row);
			if (weather) lane.dataset.weather = weather.ability;
			else delete lane.dataset.weather;
			lane.querySelector(".lane-horn").replaceChildren(...(player.horns[row] ? [createCardElement(player.horns[row])] : []));
			lane.querySelector(".lane-cards").replaceChildren(
				...player.rows[row].map((card) => {
					const el = createCardElement(card, powerOf(match, card, seat));
					markCard(el, match, card); // the Old Man's token, the mark of Possessed
					if (before && !before.has(card.uid)) el.classList.add("fresh");
					return el;
				})
			);
		}
		const hand = lanes[place].hand;
		hand.querySelector(".lane-label small").textContent = `${player.name} · ${player.hand.length} cards`;
		hand.querySelector(".lane-cards").replaceChildren(...sortHand(player.hand).map((card) => createCardElement(card)));
		showProfile(place, seat);
	}
	document.getElementById("watch-weather").replaceChildren(
		...(match.weather.length ? match.weather.map((card) => createCardElement(card)) : [document.createTextNode("Clear skies.")])
	);
	const roundBox = document.getElementById("watch-round");
	const lines = match.rounds.map((round, i) => element("div", "", `Round ${i + 1}: ${round.p1} – ${round.p2} · ${round.winner ? match[round.winner].name : "draw"}`));
	roundBox.replaceChildren(element("b", "", `Round ${Math.min(match.round, 3)}`), ...lines);
}

// A player's box: name and faction, leader, total, lives (gems), deck, and whether they play or passed.
function showProfile(place, seat) {
	const match = watching.match;
	const player = match[seat];
	const box = document.getElementById(`wp-${place}`);
	box.dataset.faction = player.faction;
	const playing = match.phase === "play" && match.turn === seat && !match.choice;
	box.classList.toggle("active", playing);
	box.classList.toggle("passed", player.passed && match.phase === "play");

	const who = element("div", "wp-who");
	const avatar = element("span", "avatar", player.name[0]);
	const text = element("span", "");
	const faction = element("small", "");
	faction.append(element("span", "faction-pennant"), FACTIONS[player.faction] ? FACTIONS[player.faction].name : "Neutral");
	text.append(element("b", "", player.name), faction);
	who.append(avatar, text);

	const leader = element("div", "wp-leader");
	leader.append(createCardElement(player.leader));

	const numbers = element("div", "wp-numbers");
	const gems = element("span", "wp-gems");
	for (let i = 0; i < 2; i++) gems.append(element("i", i >= player.lives ? "lost" : ""));
	const state = playing ? "Playing..." : player.passed && match.phase === "play" ? "Passed" : "";
	numbers.append(element("span", "wp-total", totalScore(match, seat)), gems, element("span", "", `Deck: ${player.deck.length} cards`), element("span", "wp-state", state));
	box.replaceChildren(who, leader, numbers);
}

// ---------- Your deck, in the lobby ----------

function showMyDeck() {
	const stats = deckStats(myFaction);
	lobby.dataset.faction = myFaction;
	document.getElementById("my-deck-name").textContent = `${FACTIONS[myFaction].name} deck`;
	document.getElementById("my-deck-size").textContent = `${stats.total} cards · ${stats.units} units · ${stats.specials} specials`;
	document.getElementById("lobby-me-avatar").textContent = ME.name[0] || "";
}

// ---------- The deck screen ----------
// Opened by the deck box, BEFORE a match (a deck never changes during a match). You choose a faction (each one
// has its own deck) and add or remove cards, like in the deck builder.
// All the changes go into DRAFTS, copies of your saved decks. Save: the drafts become your decks, and you go
// back to the lobby with the chosen one. Cancel: the drafts are thrown away, nothing changed.
// Save is refused while the deck breaks a rule (checkDeck, the game's real deck rules in core/deck.js).

const decksScreen = document.getElementById("decks");
let chosen = myFaction; // the faction on the deck screen
let drafts = null; // faction -> { leader, cards }: the decks being edited, until Save or Cancel

function openDecks() {
	if (hosting || joining || starting) return;
	chosen = myFaction;
	drafts = structuredClone(savedDecks);
	playSound("explaining");
	lobby.hidden = true;
	decksScreen.hidden = false;
	showDeckScreen();
}

function closeDecks(save) {
	if (save) {
		const problems = checkDeck(deckList(chosen));
		if (problems.length > 0) {
			playSound("discard");
			toast("Your deck isn't ready yet: see what's missing, under its numbers.");
			const box = document.getElementById("deck-problems");
			box.classList.remove("shake");
			void box.offsetWidth; // restarts the shake, even on a second try
			box.classList.add("shake");
			return;
		}
	}
	decksScreen.hidden = true;
	lobby.hidden = false;
	if (!save) {
		drafts = null;
		playSound("discard");
		return;
	}
	const changed = chosen !== myFaction;
	savedDecks = drafts;
	drafts = null;
	myFaction = chosen;
	keepDecks();
	showMyDeck();
	playSound("menu_buy");
	const box = document.getElementById("my-deck");
	box.classList.remove("saved");
	void box.offsetWidth; // restarts the flash, even after a quick second save
	box.classList.add("saved");
	toast(changed ? `Saved. You'll play the ${FACTIONS[myFaction].name} deck.` : "Saved.");
}

// The deck being edited, as a deck list checkDeck understands.
function deckList(faction) {
	return { name: FACTIONS[faction].name, faction: faction, leader: drafts[faction].leader, cards: drafts[faction].cards };
}

function pickFaction(id) {
	if (id === chosen) return;
	chosen = id;
	playSound("card");
	showDeckScreen();
}

// Which cards a faction's deck may hold: its own and the neutral ones, not leaders, not the cards nobody owns.
function fits(id, faction) {
	const card = CARDS[id];
	return card.type !== "leader" && card.count > 0 && (card.faction === "neutral" || card.faction === faction);
}

// Click a card in the collection: one copy goes into the deck (if you have one left). Click one in the deck: back.
function addCard(id) {
	const cards = drafts[chosen].cards;
	if ((cards[id] || 0) >= CARDS[id].count) return;
	cards[id] = (cards[id] || 0) + 1;
	playSound("menu_buy");
	showDeckScreen();
}

function removeCard(id) {
	const cards = drafts[chosen].cards;
	if (!cards[id]) return;
	cards[id]--;
	if (cards[id] === 0) delete cards[id];
	playSound("discard");
	showDeckScreen();
}

// Click the leader: the next leader this faction can have.
function nextLeader() {
	const leaders = Object.keys(CARDS).filter((id) => CARDS[id].type === "leader" && (CARDS[id].faction === "neutral" || CARDS[id].faction === chosen));
	const deck = drafts[chosen];
	deck.leader = leaders[(leaders.indexOf(deck.leader) + 1) % leaders.length];
	playSound("card");
	showDeckScreen();
}

function showDeckScreen() {
	decksScreen.dataset.faction = chosen;
	const deck = drafts[chosen];

	// The 4 factions. "In use": the one you play with now.
	const choices = FACTION_IDS.map((id) => {
		const button = element("button", "faction-choice");
		button.dataset.faction = id;
		if (id === chosen) button.classList.add("picked");
		const text = element("span", "");
		text.append(element("b", "", FACTIONS[id].name), element("small", "", `${deckStats(id, drafts[id]).total} cards`));
		button.append(element("span", "faction-pennant"), text);
		if (id === myFaction) button.append(element("span", "in-use", "In use"));
		button.addEventListener("click", () => pickFaction(id));
		return button;
	});
	document.getElementById("faction-choices").replaceChildren(...choices);

	// The collection: every card this faction can use, with how many copies are left to add.
	const bank = Object.keys(CARDS)
		.filter((id) => fits(id, chosen) && CARDS[id].count - (deck.cards[id] || 0) > 0)
		.map((id) => {
			const el = cardOf(id, `x${CARDS[id].count - (deck.cards[id] || 0)}`);
			el.addEventListener("click", () => addCard(id));
			return el;
		});
	keepScroll("bank-cards", bank);

	// The deck: every card in it, with how many copies.
	const inDeck = Object.entries(deck.cards).map(([id, copies]) => {
		const el = cardOf(id, `x${copies}`);
		el.addEventListener("click", () => removeCard(id));
		return el;
	});
	keepScroll("deck-cards", inDeck);

	// The leader, the numbers (red when they break a rule), and what's wrong, in words.
	const leader = cardOf(deck.leader);
	leader.addEventListener("click", nextLeader);
	document.getElementById("deck-leader").replaceChildren(leader);
	const stats = deckStats(chosen, deck);
	document.getElementById("stat-total").textContent = stats.total;
	setStat("stat-units", stats.units < MIN_UNITS ? `${stats.units} / ${MIN_UNITS}` : stats.units, stats.units < MIN_UNITS);
	setStat("stat-specials", `${stats.specials} / ${MAX_SPECIALS}`, stats.specials > MAX_SPECIALS);
	document.getElementById("stat-strength").textContent = stats.strength;
	const problems = checkDeck(deckList(chosen));
	document.getElementById("deck-problems").textContent = problems.map((p) => p[0].toUpperCase() + p.slice(1) + ".").join(" ");
}

function setStat(id, text, bad) {
	const el = document.getElementById(id);
	el.textContent = text;
	el.classList.toggle("bad", bad);
}

// Puts new cards in a panel without jumping back to its top.
function keepScroll(id, cards) {
	const panel = document.getElementById(id);
	const scroll = panel.scrollTop;
	panel.replaceChildren(...cards);
	panel.scrollTop = scroll;
}

// A card, with a number under its name (copies), if given.
function cardOf(id, count = "") {
	const el = createCardElement({ ...CARDS[id], id: id, uid: id });
	if (count) el.querySelector(".card-text").append(element("span", "count-badge", count));
	return el;
}

// ---------- The leaderboard, your record, the counts ----------

// The top 10 from the database (most wins), then "···" and your place, unless you're in the top 10 already.
function showLeaders(top = []) {
	const rows = top.map((player, i) => {
		const you = player.uid === ME.uid;
		const row = leaderRow(i + 1, you ? `${player.nickname} (you)` : player.nickname, player.wins || 0, player.losses || 0);
		if (you) row.classList.add("you");
		return row;
	});
	if (ME.uid && !top.some((player) => player.uid === ME.uid)) {
		if (top.length > 0) rows.push(element("li", "leaders-gap", "···"));
		const you = leaderRow(ME.rank, `${ME.name} (you)`, ME.wins, ME.losses);
		you.classList.add("you");
		rows.push(you);
	}
	document.getElementById("leaders-list").replaceChildren(...rows);

	document.getElementById("lobby-me-name").textContent = ME.name;
	document.getElementById("lobby-me-record").textContent = `${ME.wins} wins · ${ME.losses} losses · rank ${ME.rank}`;
	document.getElementById("stat-wins").textContent = ME.wins;
	document.getElementById("stat-losses").textContent = ME.losses;
	const games = ME.wins + ME.losses;
	document.getElementById("stat-rate").textContent = games ? `${Math.round((100 * ME.wins) / games)}%` : "–"; // a new player: no games yet
}

function leaderRow(rank, name, wins, losses) {
	const row = element("li", "leader-row");
	row.append(element("span", "rank", rank), element("span", "name", name), element("span", "record", `${wins}-${losses}`), element("span", "wins", wins));
	return row;
}

// Asks the database again (every REFRESH_MS): your record and place, the top 10, how many players are online.
async function refresh() {
	try {
		const [mine, top, online] = await Promise.all([accounts.loadPlayer(ME.uid), net.topPlayers(10), net.playersOnline()]);
		if (mine) {
			ME.wins = mine.wins || 0;
			ME.losses = mine.losses || 0;
		}
		ME.rank = await net.rankOf(ME.wins);
		showLeaders(top);
		document.getElementById("online-count").textContent = Math.max(online, 1); // you're online, at least
	} catch (error) {
		console.error("The leaderboard couldn't be loaded:", error);
	}
	countViewers();
}

// How many people watch each live game (only while the live games are on show: each count is a read).
async function countViewers() {
	if (view !== "live" || !net) return;
	for (const game of liveGames.values()) {
		if (game.leaving) continue;
		net.viewersOf(game.id).then((n) => {
			game.viewers = n;
			updateLiveRow(game);
		}).catch(() => {});
	}
}

// You, as the database knows you, for hosting and joining.
const playerNow = () => ({ uid: ME.uid, nickname: ME.name, wins: ME.wins });


// ---------- Opening and leaving ----------
// One VISIT of the lobby lasts from openLobby() to leaving it (Back, Sign out). The visit keeps what it started, so
// leaving can stop all of it: the database listeners and the "still here" timers. A screen that stayed hidden but
// kept listening would go on counting you as online, and your waiting game would stay in everyone's list.

const lobbyScreen = document.getElementById("lobby-screen");
const gate = document.getElementById("auth-gate");
let visit = null; // { live, stopAccount, stopLobby, timers } while the lobby is open, or null
let goBack = () => {}; // where leaving leads (main.js gives the main menu's showMenu)

// main.js calls this once. back: where Back and Sign out lead.
export function setupLobby(back) {
	goBack = back;
	hostButton.addEventListener("click", hostGame);
	document.getElementById("cancel-button").addEventListener("click", cancelHosting);
	document.getElementById("my-deck").addEventListener("click", openDecks);
	document.getElementById("decks-back").addEventListener("click", () => closeDecks(false));
	document.getElementById("decks-cancel").addEventListener("click", () => closeDecks(false));
	document.getElementById("save-deck").addEventListener("click", () => closeDecks(true));
	document.getElementById("watch-button").addEventListener("click", toggleView);
	document.getElementById("watch-back").addEventListener("click", leaveWatch);
	document.getElementById("lobby-back").addEventListener("click", leaveLobby);
	document.getElementById("auth-gate-button").addEventListener("click", leaveLobby);
	document.getElementById("lobby-sign-out").addEventListener("click", signOut);
	document.addEventListener("keydown", onKey);

	// Closing the tab (or leaving the site) while in the lobby: your waiting game is cancelled, and you're no longer
	// online. (The browser may not finish these on the way out; then the game disappears from the lists after a while.)
	window.addEventListener("pagehide", () => {
		if (!visit || !net || starting) return;
		if (hosting && hosting.id) net.cancelGame(hosting.id).catch(() => {});
		net.gone().catch(() => {});
	});
	// Coming back from a match with the browser's Back button: the browser may show this page exactly as it was left,
	// on "Here we go!". Load it again instead.
	window.addEventListener("pageshow", (event) => {
		if (event.persisted && starting) location.reload();
	});

	showMyDeck();
	buildBoard();
	showView("open");
	setInterval(updateTimes, 500);
}

// The keys, only while the lobby is on the screen. A key the card view already used (right-click a card: ← → go
// through the cards, Esc closes it) is left alone: event.defaultPrevented says so (js/ui/picker.js).
function onKey(event) {
	if (lobbyScreen.hidden || event.defaultPrevented) return;
	// On the watch screen: Esc goes back to the live games.
	if (!watchScreen.hidden) {
		if (event.key === "Escape") leaveWatch();
		return;
	}
	// On the deck screen: ← → another faction, Enter saves, Esc cancels.
	if (!decksScreen.hidden) {
		const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
		if (step) pickFaction(FACTION_IDS[(FACTION_IDS.indexOf(chosen) + step + FACTION_IDS.length) % FACTION_IDS.length]);
		if (event.key === "Enter") {
			event.preventDefault(); // a focused button would also be "clicked" by Enter
			closeDecks(true);
		}
		if (event.key === "Escape") closeDecks(false);
		return;
	}
	if (!document.getElementById("found").hidden || !gate.hidden) return;
	if (event.key === "h" || event.key === "H") hostGame();
	if (event.key === "w" || event.key === "W") toggleView();
	if (event.key === "Escape") cancelHosting();
}

// The menu's Multiplayer calls this (after Sign in), and so does index.html?lobby (the end screen of an online match
// comes back with it).
export function openLobby() {
	showScreen("lobby-screen");
	if (visit) return; // already open
	visit = { live: false, stopAccount: null, stopLobby: null, timers: [] };
	// It opens on the lobby itself, covered by the gate until Firebase says who you are.
	lobby.hidden = false;
	decksScreen.hidden = true;
	watchScreen.hidden = true;
	document.getElementById("found").hidden = true;
	document.getElementById("lobby-toast").hidden = true;
	document.getElementById("auth-gate-title").textContent = "Checking your account...";
	document.getElementById("auth-gate-text").textContent = "";
	document.getElementById("auth-gate-button").hidden = true;
	gate.hidden = false;
	signInGate(visit);
}

// "‹ Back to the menu" (and the gate's button): your waiting game is cancelled, then the main menu.
function leaveLobby() {
	if (!visit || starting) return;
	cancelHosting();
	endVisit();
	goBack();
}

// SIGN OUT: then the main menu, which shows "Sign in" again.
async function signOut() {
	if (!visit || starting) return;
	// Your waiting game is deleted, and you leave "players online", BEFORE signing out: once signed out, the database
	// refuses both, and your game would stay in everyone's open games for a few minutes.
	const waitingId = hosting ? hosting.id : null;
	endVisit(false);
	if (net && waitingId) await net.cancelGame(waitingId).catch(() => {});
	if (net) await net.gone().catch(() => {});
	if (accounts) await accounts.signOut();
	goBack();
}

// Stops everything the visit started, and empties the lists for the next visit (the database sends them again).
// sayGone: also leave "players online" (Sign out does that itself, and waits for it).
function endVisit(sayGone = true) {
	const ending = visit;
	visit = null;
	backToLobby(); // not hosting or joining anymore
	if (watching) {
		const session = watching;
		watching = null;
		if (session.stop) session.stop();
	}
	drafts = null; // a deck screen left open: nothing is saved
	if (ending.stopAccount) ending.stopAccount();
	if (ending.stopLobby) ending.stopLobby();
	ending.timers.forEach(clearInterval);
	if (sayGone && net && ending.live) net.gone().catch(console.error);
	games.clear();
	liveGames.clear();
	list.replaceChildren();
	document.getElementById("live-list").replaceChildren();
	showView("open");
}

// ---------- Who's signed in (Firebase, js/net/accounts.js) ----------
// The lobby is only for a signed-in player. Firebase remembers the sign-in from the menu, so it usually answers
// "yes, it's DuneWalker" within a second. Nobody signed in, or no internet: the gate says so and offers the way back
// to the menu (where Sign in is). Then the lists, the leaderboard and the counts start.
// v: this visit. An answer that comes after you left (a slow connection) is ignored: `visit !== v`.
async function signInGate(v) {
	const stop = (title, text) => {
		if (visit !== v) return;
		document.getElementById("auth-gate-title").textContent = title;
		document.getElementById("auth-gate-text").textContent = text;
		document.getElementById("auth-gate-button").hidden = false;
		gate.hidden = false;
	};
	try {
		[accounts, net] = await Promise.all([import("../net/accounts.js"), import("../net/online.js")]);
	} catch {
		return stop("No connection", "Online play needs the internet (Firebase couldn't be reached).");
	}
	if (visit !== v) return; // you left while it was loading
	v.stopAccount = accounts.onPlayerChange((player, error) => {
		if (visit !== v) return;
		if (error) return stop("No connection", "Your account couldn't be loaded. Check the internet, then open Multiplayer again.");
		if (!player) return stop("Sign in first", "Multiplayer needs an account: go back to the menu and click Multiplayer.");
		if (v.live) return; // (Firebase answers again after a token refresh: everything is running already)
		v.live = true;
		ME.uid = player.uid;
		ME.name = player.nickname;
		ME.wins = player.wins || 0;
		ME.losses = player.losses || 0;
		showMyDeck();
		showLeaders();
		gate.hidden = true;
		startLobby(v);
	});
}

function startLobby(v) {
	v.stopLobby = net.watchLobby(onLobby, (error) => toast(`The lobby lost its connection: ${error.message}`));
	net.here(ME.name).catch(console.error);
	v.timers.push(setInterval(() => net.here(ME.name, watching ? watching.game.id : null).catch(console.error), net.HEARTBEAT_MS));
	refresh();
	v.timers.push(setInterval(refresh, REFRESH_MS));
}
