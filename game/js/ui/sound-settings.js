// THE MUSIC AND SOUND BUTTONS (css/sound.css): two small gold icons, like the reference's ♫.
//   ♫        music on/off            (the reference's own icon: the same ♫ character, color and fade)
//   speaker  sound effects on/off    (the reference has none: this one is drawn to match the ♫)
// A click turns it off (the icon fades, like the reference's), another click turns it back on. The M key turns
// the music on or off too. Everything goes to js/ui/audio.js (setAudio), which saves it in the browser, so every
// page (game, lobby, codex) shares the same choice.
//
// WHERE THEY GO: each page decides, so they sit in ITS layout instead of floating over everything. Put an empty
//   <div class="sound-toggles"></div>
// where they belong (the menu's top right corner, under your leader on the board, ...): setupSoundSettings() fills
// every one of them with the two buttons, and keeps them all showing the same thing. A page also needs
//   <link rel="stylesheet" href="css/sound.css">                         (in its <head>)
//   import { setupSoundSettings } from "./js/ui/sound-settings.js";
//   setupSoundSettings();                                                (in its script)
import { settings, setAudio, playSound } from "./audio.js";

// The speaker: a box and a cone, with two sound waves. currentColor = the button's gold.
const SPEAKER = `
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>
		<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
	</svg>`;

const NAMES = { music: "Music", sounds: "Sound effects" };

// Each page calls this once.
export function setupSoundSettings() {
	for (const box of document.querySelectorAll(".sound-toggles")) {
		box.innerHTML = `
			<button type="button" class="sound-toggle" data-audio="music">♫</button>
			<i class="sound-gem"></i>
			<button type="button" class="sound-toggle" data-audio="sounds">${SPEAKER}</button>`;
		// A click doesn't give the button the keyboard's focus: otherwise Space or Enter, pressed later for something
		// else (the menu, the deck builder), would click it again.
		box.addEventListener("mousedown", (event) => event.preventDefault());
	}
	// One listener for all of them (a page can have several: the menu's, the board's...).
	document.addEventListener("click", (event) => {
		const button = event.target.closest(".sound-toggle");
		if (button) toggle(button.dataset.audio);
	});
	document.addEventListener("keydown", (event) => {
		// Typing a nickname with an "m" in it isn't a shortcut.
		if (event.target instanceof Element && event.target.matches("input, textarea")) return;
		if (event.key === "m" || event.key === "M") toggle("music");
	});
	show();
}

// Music or sound effects ("music" / "sounds"): on becomes off, off becomes on.
function toggle(kind) {
	setAudio({ [kind]: !settings[kind] });
	playSound("card"); // silent when the sound effects were just turned off
	show();
}

// Every button shows the setting: full gold when on, faded when off. The tooltip says what a click does.
function show() {
	for (const button of document.querySelectorAll(".sound-toggle")) {
		const kind = button.dataset.audio;
		const on = settings[kind];
		button.classList.toggle("off", !on);
		button.setAttribute("aria-pressed", String(on));
		button.title = `${NAMES[kind]}: ${on ? "on" : "off"}. Click to turn ${on ? "off" : "on"}${kind === "music" ? " (or press M)" : ""}.`;
	}
}
