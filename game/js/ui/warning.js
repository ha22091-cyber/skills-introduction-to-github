// THE WARNING BOX: a message inside the game, instead of the browser's alert() box. The browser's box looks like a
// web page (it starts with the site's address, "127.0.0.1:5500 says"), and it would also throw the player out of
// fullscreen. Close it with OK, Enter, Esc, or a click on the dark background.
// The look: .overlay in css/match.css (the same dark screen as the coin toss and the end screen), and #warning there.
const box = document.getElementById("warning");

// main.js calls this once.
export function setupWarning() {
	document.getElementById("warning-ok").addEventListener("click", closeWarning);
	box.addEventListener("click", (event) => {
		if (event.target === box) closeWarning(); // the dark background, not the text or the button
	});
	document.addEventListener("keydown", (event) => {
		if (box.hidden || (event.key !== "Enter" && event.key !== "Escape")) return;
		// The button that opened the box (Start game) still has the keyboard focus: without this, Enter would also
		// "click" it again and open the box right back up. The same trick as in picker.js.
		event.preventDefault();
		closeWarning();
	});
}

// title: the big line on top. lines: the reasons, one per line (a list of texts).
export function showWarning(title, lines) {
	document.getElementById("warning-title").textContent = title;
	const items = lines.map((line) => {
		const li = document.createElement("li");
		li.textContent = line;
		return li;
	});
	document.getElementById("warning-list").replaceChildren(...items);
	box.hidden = false;
}

function closeWarning() {
	box.hidden = true;
}
