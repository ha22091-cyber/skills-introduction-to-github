// AN ONLINE MATCH (2026-11-22): index.html?match=<id> plays that match against the other player, on the SAME board
// as single player. The lobby (ui/lobby.js) opens it once both players are in.
// This file connects: it checks who's signed in, loads the match from the database (both decks and the seed), finds
// your seat (the host plays p1, the guest p2), then hands the match to ui/match-flow.js (startOnlineMatch) and feeds
// it every move of the log as it comes (receiveMove). Your own moves are sent with js/net/online.js (sendMove).
// At the end it counts your win or loss on your account.
// Reloading the page is safe: the moves so far are carried out again, and the match goes on where it was.
import { startOnlineMatch, receiveMove } from "./match-flow.js";
import { showWarning } from "./warning.js";
import { showScreen } from "./screens.js";

const statusBox = document.getElementById("online-status");
export const LOBBY_PAGE = "index.html?lobby"; // the end screen's "Back to the lobby" (main.js)

export async function startOnline(id) {
	showScreen("board-screen");
	say("Connecting...");
	let net;
	let accounts;
	try {
		[net, accounts] = await Promise.all([import("../net/online.js"), import("../net/accounts.js")]);
	} catch {
		return stop("No connection", "Online play needs the internet (Firebase couldn't be reached).");
	}
	// Who's signed in. If the profile can't be loaded, say so instead of staying on "Connecting..." forever.
	// TWO WINDOWS OF THE SAME BROWSER SHARE ONE SIGN-IN: signing in as another player in one window signs this window
	// in as that player too. Then this screen would send moves for the wrong seat (refused) and the match would
	// seem stuck. So the listener stays on: if the account changes during the match, the match stops with a message.
	let answered = false;
	let playingAs = null;
	const { player, error } = await new Promise((resolve) => {
		accounts.onPlayerChange((player, error) => {
			if (!answered) {
				answered = true;
				return resolve({ player, error });
			}
			if (error) return; // a short network problem later on isn't an account change
			if (playingAs && (!player || player.uid !== playingAs)) {
				stop("Another account signed in", "This browser now uses a different account (in another tab or window). For two players on one PC, use two different browsers, or one normal and one private (incognito) window.");
			}
		});
	});
	playingAs = player && player.uid;
	if (error) return stop("No connection", "Your account couldn't be loaded. Check the internet and reload the page.");
	if (!player) return stop("Sign in first", "Go back to the menu and click Multiplayer.");

	let data;
	try {
		data = await net.loadMatch(id);
	} catch (error) {
		return stop("The match couldn't be loaded", error.message);
	}
	if (!data) return stop("This match doesn't exist", "It may have been cancelled.");
	const seat = data.host.uid === player.uid ? "p1" : data.guest && data.guest.uid === player.uid ? "p2" : null;
	if (!seat) return stop("This isn't your match", "Only its two players can play it. (Watch it from the lobby.)");
	if (data.status === "waiting") return stop("Nobody has joined yet", "Go back to the lobby and wait there.");

	// Both players must run the same version of the game (js/net/online.js, gameVersion): otherwise the two screens
	// would play two different matches. Checked before the first move, so the match doesn't start at all.
	let mine;
	try {
		mine = await net.gameVersion();
	} catch (error) {
		return stop("The match couldn't be loaded", `${error.message} Reload the page to try again.`);
	}
	if (data.host.deck.version !== mine || data.guest.deck.version !== mine) {
		console.error("Different versions. Mine:", mine, "host:", data.host.deck.version, "guest:", data.guest.deck.version);
		return stop("Different versions of the game", net.OTHER_VERSION);
	}

	// The Game Master marks change what the engine allows, so both screens MUST have the same ones: if they can't be
	// read, the match doesn't start (guessing "no GM" on one computer only would split the two matches apart).
	let gm;
	try {
		gm = await net.gameMasters(data);
	} catch (error) {
		return stop("The match couldn't be loaded", `${error.message} Reload the page to try again.`);
	}
	const setup = {
		players: {
			p1: { name: data.host.nickname, deck: data.host.deck, gm: gm.p1 },
			p2: { name: data.guest.nickname, deck: data.guest.deck, gm: gm.p2 },
		},
		seed: data.seed,
		seat: seat,
		send: (move) => net.sendMove(id, move),
		// The host's screen writes the rounds' scores, for the lobby's live games. (The last round's go with the end.)
		onRound: (match) => {
			if (seat === "p1" && match.phase !== "matchEnd") net.saveRounds(id, match.rounds).catch(console.error);
		},
		// The end: the match is marked over, then your win or loss is counted (once, even after a reload).
		onEnd: async (match) => {
			const result = match.winner === seat ? "win" : match.winner ? "loss" : "draw";
			try {
				await net.finishMatch(id, match.winner, match.rounds);
				await net.reportResult(id, seat, result);
			} catch (error) {
				console.error(error);
				showWarning("Your result wasn't saved", [error.message || String(error)]);
			}
		},
	};

	let delivered = -1; // how many moves of the log the screen has; -1: the match hasn't started on screen yet
	net.watchMoves(
		id,
		(moves) => {
			if (delivered === -1) {
				say("");
				try {
					startOnlineMatch(setup, moves.map((m) => m.move));
				} catch (error) {
					return stop("The match couldn't start", error.message); // e.g. a deck that breaks the deck rules
				}
				delivered = moves.length;
				return;
			}
			for (; delivered < moves.length; delivered++) receiveMove(moves[delivered].move);
		},
		(error) => stop("The connection to the match was lost", `${error.message} Reload the page to go on.`)
	);
}

function say(text) {
	statusBox.textContent = text;
	statusBox.hidden = !text;
}

// Something went wrong: the message, and the end screen's button takes you back to the lobby.
function stop(title, text) {
	say("");
	showWarning(title, [text]);
	document.getElementById("end-screen").hidden = false;
	document.getElementById("end-title").textContent = title;
	document.getElementById("end-text").textContent = text;
	document.getElementById("end-rounds").hidden = true;
}
