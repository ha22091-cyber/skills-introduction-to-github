// ENTRY POINT: the only script index.html loads. It sets up every screen. The game opens on the Title screen
// ("Click to start"), then the Main menu (ui/main-menu.js, 2026-11-21); Single player leads to the deck builder,
// and its Start game to the board; Multiplayer to the lobby (ui/lobby.js), Codex to the codex (ui/codex.js).
// Every screen is in index.html: there are no other pages (docs/screens.md).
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
import { setupMainMenu, showMenu, fullscreenAtFirstClick } from "./ui/main-menu.js";
import { hideEndScreen } from "./ui/end-screen.js";
import { setupGameMaster } from "./ui/game-master.js";
import { startOnline, LOBBY_PAGE } from "./ui/online-match.js";
import { setupCodex } from "./ui/codex.js";
import { setupLobby, openLobby } from "./ui/lobby.js";
import { setupSoundSettings } from "./ui/sound-settings.js";
import { playScreenMusic } from "./ui/audio.js";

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
setupCodex(showMenu); // the codex screen; its "Back to the menu" shows the menu (ui/codex.js)
setupLobby(showMenu); // the multiplayer lobby screen; Back and Sign out lead to the menu (ui/lobby.js)
setupGameMaster(game, doMove); // the Game Master's powers, for an account with role "gm" (ui/game-master.js)
setupSoundSettings(); // the ♫ and speaker buttons on each screen: music and sound effects on/off (ui/sound-settings.js)

// The page opens on the Title screen without calling showScreen, so its music is started here. (It really starts at
// the first click: browsers allow no sound before one. ui/audio.js)
playScreenMusic("menu-screen");

// AN ONLINE MATCH: index.html?match=<id> (the lobby opens it). It skips the menu and plays that match against the
// other player (ui/online-match.js). Its end screen has one button: back to the lobby (index.html?lobby).
const params = new URLSearchParams(location.search);
const onlineMatch = params.get("match");

// Back to the main menu: from the deck builder, and from the end screen after a match.
document.getElementById("deck-builder-menu").addEventListener("click", showMenu);
document.getElementById("end-main-menu").addEventListener("click", () => {
	if (onlineMatch) return (location.href = new URL(LOBBY_PAGE, document.baseURI).href);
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
// skipping the menu and the deck builder - the fast loop used to test the board itself. index.html?lobby opens the
// multiplayer lobby (the end of an online match comes back with it). Otherwise you land on the Title screen (the menu
// screen is the one index.html shows first).
if (onlineMatch) {
	document.getElementById("play-again").hidden = true;
	document.getElementById("end-change-deck").hidden = true;
	document.getElementById("end-main-menu").textContent = "Back to the lobby";
	fullscreenAtFirstClick(); // the lobby was fullscreen: the first click in the match turns it on again
	startOnline(onlineMatch);
} else if (params.has("lobby")) {
	openLobby();
} else if (["hotseat", "sandstorm", "abilities"].some((word) => location.search.includes(word))) {
	showScreen("board-screen");
	startMatch();
}
