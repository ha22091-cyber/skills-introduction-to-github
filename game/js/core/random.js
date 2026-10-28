// SHARED RANDOMNESS: every random thing in a match (the shuffle, the coin, where a redrawn card goes back) comes
// from here, never from Math.random() directly. A match keeps a "seed" (a number) in its state. The same seed
// always gives the same "random" numbers, in the same order. So online, both computers start from the same seed,
// apply the same moves, and get the same decks and the same coin: only the moves have to be sent.
// The numbers come from "mulberry32", a well-known tiny generator: fine for a card game (not for passwords).
// Data and logic only, no HTML, like everything in core/.

// A seed for a new match: any whole number from 0 to 2^32 - 1. (Online, one computer picks it and sends it.)
export function newSeed() {
	return Math.floor(Math.random() * 4294967296);
}

// The match's next random number, from 0 up to (not including) 1, like Math.random().
// Each call moves match.seed on, so the next call gives the next number.
export function random(match) {
	match.seed = (match.seed + 0x6d2b79f5) | 0;
	let t = match.seed;
	t = Math.imul(t ^ (t >>> 15), t | 1);
	t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// A random whole number from 0 to n - 1, like Math.floor(Math.random() * n).
export function randomInt(match, n) {
	return Math.floor(random(match) * n);
}
