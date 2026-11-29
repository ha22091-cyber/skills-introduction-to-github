// AUDIO: the game's music and its short sound effects.
//
//   MUSIC  = long tracks in the background: the menu's, each faction's.       Files: assets/audio/music/
//   SOUNDS = short effects (a card played, a pass, your turn).              Files: assets/audio/sounds/
//
// TO ADD MUSIC: put the .mp3 in assets/audio/music/ and write its file name in the right list of MUSIC below.
// A list with several tracks: each time one is needed, one of them is picked at random (same chance each). To make
// one more likely, write it twice.
// TO ADD A SOUND: put the .mp3 in assets/audio/sounds/, write its name in SOUND_FILES, then call
// playSound("its-name") where it should play.
//
// The player's choices (music on/off, sounds on/off, both volumes) are kept in the browser (localStorage), so they're
// the same next time, on every page. The ♫ and speaker buttons turn them on and off (js/ui/sound-settings.js); the
// volumes keep their defaults below (no slider for them since 2026-11-24, to keep it simple).
//
// Sound belongs to the screen, so the engine (core/) never plays one: the AI tries out moves on a copy of the
// match, and you'd hear every card it only thought about.

// ---------- What plays (the only part you need to edit) ----------

// The music lists. Each name is a file in assets/audio/music/. THESE ARE PLACEHOLDERS (2026-11-24): the files don't
// exist yet, so the game is silent there (the console says which file is missing). Put a file with that name in the
// folder, or change the name here.
const MUSIC = {
	menu: ["menu.mp3"], // the title, the main menu and the deck builder
	// The codex (js/ui/codex.js: it starts this list itself, a moment after it opens). A TRY-OUT (2026-11-24): "Call of the Ancients" (A Plague Tale: Requiem, copyrighted:
	// swap it before the game is published), its first 30 s + 5 s of silence, so the loop has a quiet pause.
	codex: ["codex.mp3"],

	// A match: the soundtrack of YOUR faction (the player at this screen), picked at random from its list.
	// The ids are the factions' ids (core/factions.js).
	// Mesopotamia (2026-11-29): "Olympus Aflame" (Hades II, copyrighted: a TRY-OUT for the class demo, swap it before
	// the game is published). Made quieter to sit with the other sounds, 7 min. One track in the list, so it loops.
	mesopotamia: ["mesopotamia-olympus-aflame.mp3"],
	// Arabs (2026-11-29): "Tisser la Beauté" (Sirène, copyrighted: a TRY-OUT for the class demo, swap it before the
	// game is published). The whole song, 3 min 15 s, made quieter to sit with the other sounds. The usual Arab music
	// (the user's choice: common, not rare). Alone in the list for now, so it loops; add the main track next to it.
	arabs: ["arabs-rare-tisser-la-beaute.mp3"],
	monsters: ["monsters-1.mp3", "monsters-2.mp3"],
	kurds: ["kurds-1.mp3", "kurds-2.mp3"],
	match: ["battle.mp3"], // a match whose faction has no list above (the ?abilities test deck has no faction)
};

// EASTER EGGS (2026-11-29): a rare track that sometimes plays INSTEAD of the list's usual music. Each time a track of
// that list starts (a match begins, or a track ends), there's `chance` of it being this one: 0.1 = 1 time in 10.
// TO MAKE IT RARER OR MORE COMMON: change the chance (0.05 = 1 in 20, 0.25 = 1 in 4).
// Jinn and Monsters: "Pusher" (Justice feat. Gesaffelstein, from GTA VI, copyrighted: a TRY-OUT for the class demo,
// swap it before the game is published). The whole song, 7 min.
const RARE_MUSIC = {
	monsters: { file: "monsters-rare-pusher.mp3", chance: 0.1 },
};

// Which list each screen plays (the ids of the .screen sections in index.html). The board isn't here: a match picks
// its faction's list itself (js/ui/match-flow.js calls playFactionMusic).
const SCREEN_MUSIC = {
	"menu-screen": "menu",
	"deck-builder-screen": "menu", // the same list as the menu: it just keeps playing, it doesn't start again
	"lobby-screen": "menu", // the multiplayer lobby: the menu's music too
	// (The codex isn't here: it starts its own list a moment after it opens, js/ui/codex.js.)
};

const SOUND_FILES = [
	"card", // the mouse goes onto a card you can pick, or you pick it
	"common1", "common2", "common3", // a card is played on a row (ROW_SOUNDS below)
	"explaining", // the card view opens, or goes to another card
	"pass", // a player passes
	"round1_start", // round 1 starts
	"round_win", // a player at this screen wins a round
	"round_lose", // the other side wins a round: your life gem breaks (2026-11-29, copied from the reference's sfx/)
	"turn_me", "turn_op", // your turn, the opponent's turn
	"menu_buy", // deck builder: a card goes from the collection into your deck
	"discard", // deck builder: a card goes from your deck back to the collection
	// The codex (js/ui/codex.js). TRY-OUTS (2026-11-26), copied from the reference's sfx/: the user decides if they stay.
	"menu_opening", // the codex opens
	"redraw", // the redraw window ("swap your cards") opens at the start of a match (js/ui/redraw.js); and, for
	// now, the codex shows another faction (the user hasn't decided that one yet)
	"game_buy", // the codex shows another tab (Cards, Abilities, Story) or filter
	// The Sandstorm weather card (WEATHER_SOUNDS below). Made 2026-11-26 from the user's sandstorm recording: 3.9 s of
	// it, about 3 semitones lower, softer, quieter, with a 0.6 s fade in and a 2 s fade out.
	"sandstorm",
	// Rain and Sunstroke (2026-11-28), the same kind of clip: about 5 s, fades in and out, no loop, as loud as the storm.
	// Made from free Mixkit sound effects (mixkit.co, free license, no credit needed):
	//   rain       heavy rain drops, the hiss softened a little and given some body, and a thunder crash 0.45 s in:
	//              the lightning flash on the rows comes at the same moment (css/weather-motion.css)
	//   sunstroke  a hot whoosh, then a low burning roar (a fire sound, deeper and muffled) with a few ember crackles
	"rain",
	"sunstroke",
	// The Genie (2026-11-28, js/ui/wish.js and js/ui/genie-magic.js), also made from free Mixkit sound effects:
	//   genie_wish     the wish window opens: a mysterious harp and a soft magic swoosh (3.8 s)
	//   genie_granted  a wish is granted (both players hear it): a magic whoosh, then at 0.7 s a sparkling poof,
	//                  a puff of smoke and a shining choir, when the burst shows on the board (4.7 s)
	"genie_wish",
	"genie_granted",
	// The Red King's Crimson Flame (2026-11-28, js/ui/crimson-flame.js), also from free Mixkit sound effects:
	//   crimson_flame  he calls the fire (as his banner shows): a roar that swells up, then crackling embers (2.9 s)
	//   fire_hit       a fireball hits a unit: a short sizzling burst with a soft thump (0.9 s; up to six in a row)
	//   embers_burn    a burning row flares up at the start of a turn: a flare of flame and a few crackles (1.8 s)
	"crimson_flame",
	"fire_hit",
	"embers_burn",
];

// Which sound a card makes when it's played, by its row.
const ROW_SOUNDS = { close: "common1", ranged: "common2", siege: "common3" };

// WEATHER SOUNDS (2026-11-26): a short sound when a weather card is played, by the card's ability id (core/cards.js).
// Each file is a brief clip (about 4.7 s) that fades in and out by itself, so it never loops: you hear the storm
// arrive, then it's quiet again. Only ONE weather sound plays at a time: a new one (or Clear Weather, or the end of
// the round) fades out the one still playing, so rain + sandstorm + sunstroke never pile up.
// TO ADD ONE: put e.g. rain.mp3 in assets/audio/sounds/, add "rain" to SOUND_FILES and rain: "rain" here.
const WEATHER_SOUNDS = { sandstorm: "sandstorm", rain: "rain", sunstroke: "sunstroke" };

// ---------- The player's settings ----------

const SAVE_KEY = "aom-audio";
export const settings = load();

function load() {
	const defaults = { music: true, sounds: true, musicVolume: 0.4, soundVolume: 0.8 };
	// The browser can refuse localStorage (a private window): then the defaults are used, and nothing breaks.
	try {
		return { ...defaults, ...JSON.parse(localStorage.getItem(SAVE_KEY)) };
	} catch {
		return defaults;
	}
}

function save() {
	try {
		localStorage.setItem(SAVE_KEY, JSON.stringify(settings));
	} catch {
		// not saved this time: it still works until the page is closed
	}
}

// The Settings panel calls this: setAudio({ music: false }) or setAudio({ soundVolume: 0.5 }).
export function setAudio(changes) {
	Object.assign(settings, changes);
	save();
	if (!settings.music) {
		fadeTo(0, () => music.pause());
	} else if (music.paused) {
		startTrack();
	} else {
		fadeTo(settings.musicVolume);
	}
}

// ---------- Sounds ----------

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

// It answers (a promise) true if the sound really plays, false if not: off, blocked, or the window isn't active. Most
// callers ignore that; the codex uses it to try its opening sound again at the first click.
export function playSound(name) {
	const sound = sounds[name];
	if (!sound) {
		console.error(`There is no sound "${name}" in audio.js`);
		return Promise.resolve(false);
	}
	if (!settings.sounds) return Promise.resolve(false);
	// A game that isn't the active window stays quiet. Windows sends the mouse and the wheel to whatever is under the
	// mouse, even a window in the background, so moving or scrolling over it would otherwise make sounds.
	if (!document.hasFocus()) return Promise.resolve(false);
	// A copy each time, so sounds in quick succession (the mouse going over your hand) don't cut each other off.
	// Browsers block sound until the player's first click. play() then fails, which is fine: it just stays silent.
	const copy = sound.cloneNode();
	copy.volume = settings.soundVolume;
	return copy.play().then(() => true, () => false);
}

// ---------- Weather sounds ----------

let weatherSound = null; // the weather clip playing now (a copy of the sound), or null

// match-flow.js calls this when a special card is played, with its ability id ("sandstorm", "rain", "clear", ...).
// A weather card with a sound plays it (and fades out the one still playing); Clear Weather only fades it out.
export function playWeatherSound(ability) {
	if (!WEATHER_SOUNDS[ability] && ability !== "clear") return; // not weather, or weather with no sound yet
	stopWeatherSound();
	const sound = sounds[WEATHER_SOUNDS[ability]];
	if (!sound || !settings.sounds || !document.hasFocus()) return; // the same rules as playSound
	const copy = sound.cloneNode();
	copy.volume = settings.soundVolume;
	copy.addEventListener("ended", () => {
		if (weatherSound === copy) weatherSound = null;
	});
	weatherSound = copy;
	copy.play().catch(() => {});
}

// The weather clip still playing (if any) fades out in about a third of a second. The end of a round calls it too.
export function stopWeatherSound() {
	const copy = weatherSound;
	if (!copy) return;
	weatherSound = null;
	const timer = setInterval(() => {
		if (copy.volume <= 0.05) {
			clearInterval(timer);
			copy.pause();
		} else {
			copy.volume -= 0.05;
		}
	}, 20);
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

// ---------- Music ----------
// ONE player for all the music (sounds get a new copy each time; music never plays two tracks at once).
// Changing list = the old track fades out, the new one fades in.

const music = new Audio();
let list = null; // the name of the list playing now ("menu", "mesopotamia", ...)

// screens.js calls this every time a screen is shown.
export function playScreenMusic(screenId) {
	if (SCREEN_MUSIC[screenId]) playMusic(SCREEN_MUSIC[screenId]);
}

// match-flow.js calls this when a match starts, with your faction's id ("mesopotamia").
export function playFactionMusic(faction) {
	playMusic(MUSIC[faction] ? faction : "match");
}

// Plays a list of MUSIC by its name. Nothing happens if that list is already playing (Play again keeps the music).
export function playMusic(name) {
	if (name === list) return;
	list = name;
	fadeTo(0, startTrack);
}

// Silence: the music playing now fades out, and nothing comes after it (the codex's quiet moment before its own
// music). The next playMusic or screen with music starts again.
export function stopMusic() {
	playMusic(null);
}

// A track of the list, picked at random, from the start.
function startTrack() {
	const files = MUSIC[list] || [];
	if (files.length === 0 || !settings.music) return music.pause();
	// The list's Easter egg, once in a while (RARE_MUSIC above); otherwise one of the list, each with the same chance.
	const rare = RARE_MUSIC[list];
	const file = rare && Math.random() < rare.chance ? rare.file : files[Math.floor(Math.random() * files.length)];
	music.src = `assets/audio/music/${file}`;
	// A list of one: the same track again, with no gap. Not with an Easter egg: each new start rolls the dice again.
	music.loop = files.length === 1 && !rare;
	music.volume = 0;
	music.play().then(() => fadeTo(settings.musicVolume)).catch(() => {}); // blocked before the first click: see below
}

// The end of a track: another one of the same list, picked at random.
music.addEventListener("ended", startTrack);

music.addEventListener("error", () => {
	if (!music.src) return;
	console.warn(`No music file at ${decodeURI(new URL(music.src).pathname)}. Put one there, or change MUSIC in js/ui/audio.js.`);
});

// Browsers don't play anything before the player clicks or presses a key on the page. So the music is started
// again at the first click ("Click to start" is one) or key.
for (const type of ["pointerdown", "keydown"]) {
	document.addEventListener(type, () => {
		if (settings.music && music.paused && list && !music.error) startTrack();
	});
}

// The tab is hidden or the window minimized: the music waits, and goes on where it stopped when you come back.
document.addEventListener("visibilitychange", () => {
	if (document.hidden) music.pause();
	else if (settings.music && list && music.src) music.play().catch(() => {});
});

// The volume slides to `target` (0 = silent, 1 = full) in about half a second, then calls `done`.
let fadeTimer = null;
function fadeTo(target, done) {
	clearInterval(fadeTimer);
	fadeTimer = setInterval(() => {
		const gap = target - music.volume;
		if (Math.abs(gap) <= 0.05) {
			music.volume = target;
			clearInterval(fadeTimer);
			if (done) done();
		} else {
			music.volume += Math.sign(gap) * 0.05;
		}
	}, 25);
}
