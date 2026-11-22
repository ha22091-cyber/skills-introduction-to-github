// ENTRY POINT: the only script index.html loads. It sets up every screen. The game opens on the Title screen
// ("Click to start"), then the Main menu (ui/main-menu.js, 2026-11-21); Single player leads to the deck builder,
// and its Start game to the board (docs/screens.md).
// The match itself runs in ui/match-flow.js (the screen) and core/game.js (the rules).
import { setupCardView } from "./ui/card-view.js";
import { setupPlayCard } from "./ui/play-card.js";
import { holdToConfirm } from "./ui/board.js";
import { game, setupMatchFlow, startMatch, doMove } from "./ui/match-flow.js";
import { setupDeckBuilder } from "./ui/deck-builder.js";
import { setupPicker } from "./ui/picker.js";
import { setupWarning } from "./ui/warning.js";
import { setupWish } from "./ui/wish.js";
import { showScreen } from "./ui/screens.js";
import { setupMainMenu, showMenu } from "./ui/main-menu.js";
import { hideEndScreen } from "./ui/end-screen.js";
import { setupGameMaster } from "./ui/game-master.js";

console.log("Age of Mythology loaded");

// Right-click never opens the browser's menu; in the game it opens the card view. Developer tools: press F12.
document.addEventListener("contextmenu", (event) => event.preventDefault());
setupCardView();

// Open index.html?zones to see a dashed box around every board zone (handy when you change the board picture).
if (location.search.includes("zones")) {
	document.body.classList.add("show-zones");
}

setupPlayCard(game, doMove);
setupWish();
setupMatchFlow();
setupPicker();
setupWarning();
setupDeckBuilder();
setupMainMenu();
setupGameMaster(game, doMove); // the Game Master's powers, for an account with role "gm" (ui/game-master.js)

// Back to the main menu: from the deck builder, and from the end screen after a match.
document.getElementById("deck-builder-menu").addEventListener("click", showMenu);
document.getElementById("end-main-menu").addEventListener("click", () => {
	hideEndScreen();
	showMenu();
});

// Pass and Give up: hold for 3 seconds. Pass = you're done for this round; the opponent keeps playing until they
// pass too. Give up = you lose the match right away. They're moves like any other, so the engine checks them
// (Pass only works on your turn; the button is switched off the rest of the time).
holdToConfirm(document.getElementById("pass-button"), 3, () => {
	doMove({ type: "pass", seat: game.view.me });
});
holdToConfirm(document.getElementById("give-up-button"), 3, () => {
	doMove({ type: "giveUp", seat: game.view.me });
});

// Open index.html?hotseat, ?sandstorm or ?abilities to jump straight onto the board with the default deck,
// skipping the menu and the deck builder - the fast loop used to test the board itself. Otherwise you land on the
// Title screen (the menu screen is the one index.html shows first).
if (["hotseat", "sandstorm", "abilities"].some((word) => location.search.includes(word))) {
	showScreen("board-screen");
	startMatch();
}
