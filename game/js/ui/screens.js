// THE SCREEN SYSTEM (docs/screens.md): one page, one screen shown at a time. Every screen is a ".screen"
// section in index.html; showScreen hides the rest and shows the one asked for (css/style.css: "[hidden]").
// It also tells audio.js, which plays that screen's music (if it isn't playing already).
import { playScreenMusic } from "./audio.js";

export function showScreen(id) {
	for (const el of document.querySelectorAll(".screen")) {
		el.hidden = el.id !== id;
	}
	playScreenMusic(id);
}
