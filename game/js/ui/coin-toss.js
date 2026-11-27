// THE COIN TOSS, before round 1: you call heads or tails, the coin spins and lands, and whoever called it right
// goes first. The engine tosses the coin (the move { type: "coin", seat: "p1", call: "heads" }); this file only
// asks for the call and shows the coin landing. The coin's look and its spin are in css/match.css.
import { wait } from "./banner.js";

const SPIN_MS = 1600; // the same as the spin animations in css/match.css
const RESULT_MS = 1400; // how long "Heads! You go first." stays
const overlay = document.getElementById("coin-toss");
const coin = document.getElementById("coin");
const buttons = document.getElementById("coin-buttons");

// Shows the question and waits for a click on Heads or Tails. Gives back "heads" or "tails".
// It's a promise: the match flow writes `const call = await askCoinCall(...)` and waits there until the click.
export function askCoinCall(question) {
	document.getElementById("coin-question").textContent = question;
	document.getElementById("coin-text").textContent = "";
	coin.className = ""; // the coin lies still, heads up
	buttons.hidden = false;
	overlay.hidden = false;
	return new Promise((resolve) => {
		for (const button of buttons.children) {
			button.onclick = () => {
				buttons.hidden = true;
				resolve(button.dataset.call); // "heads" or "tails", from data-call in index.html
			};
		}
	});
}

// ONLINE: the other player calls the coin. The coin and the question show, without the buttons, until their call
// comes back from the database (then showCoinResult spins it).
export function showCoinWait(question) {
	document.getElementById("coin-question").textContent = question;
	document.getElementById("coin-text").textContent = "";
	coin.className = "";
	buttons.hidden = true;
	overlay.hidden = false;
}

// The coin spins and lands on `side` ("heads" or "tails"), then `text` shows under it for a moment.
// ONLINE: the match ended before the coin was called (the host ran out of time): the coin goes away.
export function hideCoin() {
	overlay.hidden = true;
}

export async function showCoinResult(side, text) {
	coin.className = side; // starts the spin that ends on that face
	await wait(SPIN_MS);
	document.getElementById("coin-text").textContent = text;
	await wait(RESULT_MS);
	overlay.hidden = true;
}
