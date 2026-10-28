// THE CARD VIEW: right-click any card to see it big on the right side of the board, with its row, power and
// what its ability does. Right-clicking another card switches to it. A click anywhere, a right-click away
// from the cards, or Esc closes it. The look is in css/card.css.
import { createCardElement, getCardData } from "./card-factory.js";
import { ABILITIES } from "../core/abilities.js";

const ROW_NAMES = { close: "Close combat", ranged: "Ranged", siege: "Siege" };
const view = document.getElementById("card-view");

// main.js calls this once: from then on, right-clicks, clicks and Esc open and close the view.
export function setupCardView() {
	document.addEventListener("contextmenu", (event) => {
		const el = event.target.closest(".card");
		const card = el ? getCardData(el) : undefined;
		if (card) showCardView(card);
		else hideCardView();
	});
	document.addEventListener("click", hideCardView);
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape") hideCardView();
	});
}

export function showCardView(card) {
	const big = createCardElement(card);
	big.classList.add("big");
	document.getElementById("view-card").replaceChildren(big);

	const ability = ABILITIES[card.ability];
	const what = card.type === "leader" ? "Leader" : `${ROW_NAMES[card.row]} · Power ${card.power}`;
	document.getElementById("view-info").replaceChildren(
		line("p", "view-meta", what),
		line("h3", "", ability ? ability.name : "No special ability"),
		line("p", "", ability ? ability.description : ""),
	);
	view.hidden = false;
}

function hideCardView() {
	view.hidden = true;
}

// One line of the info box: an element with a class and some text.
function line(tag, className, text) {
	const el = document.createElement(tag);
	el.className = className;
	el.textContent = text;
	return el;
}
