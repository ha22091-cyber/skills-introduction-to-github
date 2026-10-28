// ENTRY POINT: the only script index.html loads. It sets up the screen, then starts a match.
// The match itself runs in ui/match-flow.js (the screen) and core/game.js (the rules).
import { setupCardView } from "./ui/card-view.js";
import { setupPlayCard } from "./ui/play-card.js";
import { holdToConfirm } from "./ui/board.js";
import { game, setupMatchFlow, startMatch, doMove } from "./ui/match-flow.js";

console.log("Age of Mythology loaded");

// Right-click never opens the browser's menu; in the game it opens the card view. Developer tools: press F12.
document.addEventListener("contextmenu", (event) => event.preventDefault());
setupCardView();

// Open index.html?zones to see a dashed box around every board zone (handy when you change the board picture).
if (location.search.includes("zones")) {
	document.body.classList.add("show-zones");
}

setupPlayCard(game, doMove);
setupMatchFlow();

// Pass and Give up: hold for 3 seconds. Pass = you're done for this round; the opponent keeps playing until they
// pass too. Give up = you lose the match right away. They're moves like any other, so the engine checks them
// (Pass only works on your turn; the button is switched off the rest of the time).
holdToConfirm(document.getElementById("pass-button"), 3, () => {
	doMove({ type: "pass", seat: game.view.me });
});
holdToConfirm(document.getElementById("give-up-button"), 3, () => {
	doMove({ type: "giveUp", seat: game.view.me });
});

startMatch();
