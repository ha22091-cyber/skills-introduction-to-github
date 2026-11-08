// SOUNDS: the game's short sound effects (assets/audio/sounds/). Music will come here too (assets/audio/music/).
// To add a sound: put the file in assets/audio/sounds/, write its name in SOUND_FILES, then call
// playSound("its-name") where it should play.
// Sound belongs to the screen, so the engine (core/) never plays one: the AI tries out moves on a copy of the
// match, and you'd hear every card it only thought about.

const SOUND_FILES = [
	"card", // the mouse goes onto a card you can pick, or you pick it
	"common1", "common2", "common3", // a card is played on a row (ROW_SOUNDS below)
	"explaining", // the card view opens, or goes to another card
	"pass", // a player passes
	"round1_start", // round 1 starts
	"round_win", // a player at this screen wins a round
	"turn_me", "turn_op", // your turn, the opponent's turn
	"menu_buy", // deck builder: a card goes from the collection into your deck
	"discard", // deck builder: a card goes from your deck back to the collection
];

// Which sound a card makes when it's played, by its row.
const ROW_SOUNDS = { close: "common1", ranged: "common2", siege: "common3" };

// Every file is loaded once, when the game starts, so it's ready the moment it's needed.
const sounds = {};
for (const name of SOUND_FILES) {
	const sound = new Audio(`assets/audio/sounds/${name}.mp3`);
	sound.preload = "auto";
	sound.addEventListener("error", () => {
		console.error(`The sound file "${name}.mp3" is missing or broken (assets/audio/sounds/).`);
	});
	sounds[name] = sound;
}

export function playSound(name) {
	const sound = sounds[name];
	if (!sound) {
		console.error(`There is no sound "${name}" in audio.js`);
		return;
	}
	// A game that isn't the active window stays quiet. Windows sends the mouse and the wheel to whatever is under the
	// mouse, even a window in the background, so moving or scrolling over it would otherwise make sounds.
	if (!document.hasFocus()) return;
	// A copy each time, so sounds in quick succession (the mouse going over your hand) don't cut each other off.
	// Browsers block sound until the player's first click. play() then fails, which is fine: it just stays silent.
	sound.cloneNode().play().catch(() => {});
}

// The sound of a card being played on this row ("close", "ranged" or "siege").
export function playRowSound(row) {
	playSound(ROW_SOUNDS[row]);
}

// The "card" sound when the mouse moves onto a card in this zone (your hand, the redraw window).
// It listens to the mouse moving, not to "the mouse is over a new element": the board is drawn again after every
// move, which puts new elements under a mouse that isn't moving, and that shouldn't make a sound.
// It remembers the card, because a card rises under the mouse: the mouse can slip off its bottom edge and back.
export function setupHoverSound(zone) {
	let hovered = null; // the uid of the card the mouse was on last
	zone.addEventListener("mousemove", (event) => {
		const el = event.target.closest(".card");
		if (!el || el.dataset.uid === hovered) return;
		hovered = el.dataset.uid;
		playSound("card");
	});
	zone.addEventListener("mouseleave", () => {
		hovered = null;
	});
}
