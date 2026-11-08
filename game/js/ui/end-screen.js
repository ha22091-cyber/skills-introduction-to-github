// THE END SCREEN: who won, the score of every round, and Play again. match-flow.js decides the words.
const overlay = document.getElementById("end-screen");

// match-flow.js calls this once. onPlayAgain starts a new match (with no deck, so it reuses the last one -
// called with no args on purpose, not the click event addEventListener would otherwise pass it).
export function setupEndScreen(onPlayAgain) {
	document.getElementById("play-again").addEventListener("click", () => onPlayAgain());
}

// result: "victory", "defeat" or "draw" (it picks the title's color in css/match.css).
// The table has a column for each player, the one at the bottom of the screen first.
export function showEndScreen(match, view, title, text, result) {
	overlay.dataset.result = result;
	document.getElementById("end-title").textContent = title;
	document.getElementById("end-text").textContent = text;

	const rows = [tableRow(["", match[view.me].name, match[view.op].name])];
	match.rounds.forEach((round, i) => {
		const row = tableRow([`Round ${i + 1}`, round[view.me], round[view.op]]);
		if (round.winner === view.me) row.children[1].classList.add("won");
		if (round.winner === view.op) row.children[2].classList.add("won");
		rows.push(row);
	});
	const table = document.getElementById("end-rounds");
	table.replaceChildren(...rows);
	table.hidden = match.rounds.length === 0; // nothing to show if someone gave up during round 1
	overlay.hidden = false;
}

export function hideEndScreen() {
	overlay.hidden = true;
}

// One line of the table: a <tr> with a <td> for each value.
function tableRow(values) {
	const row = document.createElement("tr");
	for (const value of values) {
		const cell = document.createElement("td");
		cell.textContent = value;
		row.append(cell);
	}
	return row;
}
