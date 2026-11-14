// BANNERS: a strip across the middle of the board with a short message, like "Round 1" or "Opponent passed".
// banner() shows it and gives back a promise that is kept when the banner is gone, so the match flow can wait
// for it: await banner("Round 1"). While a banner shows, it covers the board, so clicks wait too.
// A banner about one player ("Your turn", "Opponent passed") is that player's FACTION banner: the faction's
// colors, its pennant at both ends, coming in from that player's side.
// The look and the motion are in css/match.css; the factions' colors and emblems in css/factions.css.
const BANNER_MS = 1200;
const el = document.getElementById("banner");

// title: the big line. text: an optional smaller line under it. ms: how long it stays.
// owner: whose banner it is, as { faction: "kurds", side: "me" } (side: "me" = the bottom of the screen, "op" =
// the top). Left out: the plain dark banner, for messages about both players ("Round 2", a draw).
export function banner(title, text = "", ms = BANNER_MS, owner = null) {
	document.getElementById("banner-title").textContent = title;
	document.getElementById("banner-text").textContent = text;
	el.style.setProperty("--banner-ms", `${ms}ms`); // the fade in and out lasts the whole time
	// data-faction and data-side are all the CSS needs. `delete` takes the attribute off again.
	if (owner) {
		el.dataset.faction = owner.faction;
		el.dataset.side = owner.side;
	} else {
		delete el.dataset.faction;
		delete el.dataset.side;
	}
	el.hidden = false;
	return wait(ms).then(() => {
		el.hidden = true;
	});
}

// A promise that is kept after `ms` milliseconds: inside an async function, `await wait(500)` pauses it for
// half a second (the rest of the page keeps running).
export function wait(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
