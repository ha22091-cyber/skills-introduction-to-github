// THE TITLE SCREEN AND THE MAIN MENU (index.html #menu-screen, css/menu.css). Moved into the game on 2026-11-21.
// 1. THE TITLE: "Click to start". The click (or Enter / Space) turns on fullscreen, with a burst of light and sparks.
//    Browsers only allow fullscreen and sound after a click: that's why the game starts with one.
// 2. THE MENU: Single player, Multiplayer, then Deck builder, Codex, How to play. The mouse or the arrow keys choose,
//    a click or Enter / Space opens. The chosen button catches fire (css/menu.css).
//      Single player, Deck builder  -> the deck builder screen
//      Multiplayer                   -> Sign in (below), then the lobby screen (ui/lobby.js)
//      Codex                         -> the codex screen (ui/codex.js)
//      How to play                   -> "coming soon"
//    Every screen is in this page (since 2026-11-27 the lobby and the codex too), so fullscreen stays on.
// 3. SIGN IN (Multiplayer): nickname + password, or "Create an account": real accounts in Firebase since
//    2026-11-21 (js/net/accounts.js). Firebase remembers the sign-in in this browser, so once signed in, Multiplayer
//    goes straight to the lobby. The Firebase code is loaded only when it's needed (import() below): without
//    internet the game still starts, only Multiplayer says there's no connection.
// 4. THE TOP RIGHT CORNER: the music and sound buttons (ui/sound-settings.js), then the account. Signed in: who, with
//    a Sign out button (2026-11-22). Signed out: a Sign in button (2026-11-24), the second way to sign in. It opens
//    the same Sign in window as Multiplayer, but afterwards you stay on the menu instead of going to the lobby.
// 5. OPENED STRAIGHT ON THE MENU: index.html?menu skips "Click to start" and shows the menu at once, and so does
//    index.html?lobby (the end screen of an online match goes back to the lobby with it; the lobby opens over the
//    menu). Fullscreen still needs a click: the first click turns it on.
// showMenu() (exported) brings the menu back from another screen (the Back buttons of the deck builder, the codex,
// the lobby, and the end screen's Main menu).
import { playSound } from "./audio.js";
import { showScreen } from "./screens.js";
import { openCodex } from "./codex.js";
import { openLobby } from "./lobby.js";

// The screens that do something when they open (start their music, ask the database...): their own opening
// function. Any other screen is just shown.
const OPENERS = { "codex-screen": openCodex, "lobby-screen": openLobby };
function openScreen(id) {
	if (OPENERS[id]) OPENERS[id]();
	else showScreen(id);
}

const menu = document.getElementById("menu-screen");
const items = [...document.querySelectorAll("#menu-box .menu-item")]; // the menu's buttons (not Sign in's)
const desc = document.getElementById("menu-desc");
let started = false; // the title's click happened
let leaving = false; // a button was opened: the menu ignores the mouse and the keys until it's shown again
let selected = -1;

// main.js calls this once.
export function setupMainMenu() {
	items.forEach(dressButton);
	for (const id of ["sign-in-go", "choose-create", "choose-login"]) dressButton(document.getElementById(id));
	makeEmbers();

	menu.addEventListener("click", (event) => {
		if (!started) return start();
		if (event.target.closest("#sign-in")) return; // Sign in's own clicks (below)
		const item = event.target.closest(".menu-item");
		if (item && !leaving) choose(items.indexOf(item));
	});
	// A click doesn't give a menu button the keyboard's focus; otherwise Space or Enter would press it a second time,
	// on top of the key handling below. (Not in Sign in: its boxes need the focus to be typed in.)
	menu.addEventListener("mousedown", (event) => {
		if (!event.target.closest("#sign-in")) event.preventDefault();
	});
	items.forEach((item, i) => item.addEventListener("mouseenter", () => started && !leaving && select(i)));
	document.addEventListener("keydown", onKey);
	setupSignIn();
	showVersion();

	// Coming back with the browser's Back button (from an online match): the browser can show this page exactly as it
	// was left. Make the menu usable again.
	window.addEventListener("pageshow", (event) => {
		if (event.persisted && !menu.hidden) showMenu();
	});

	// index.html?menu or ?lobby: straight to the menu (see 5. at the top).
	const params = new URLSearchParams(location.search);
	if (params.has("menu") || params.has("lobby")) openWithoutTitle();
}

// The menu at once, without "Click to start". Fullscreen can only start from a click, so the first click anywhere
// on the page turns it back on.
function openWithoutTitle() {
	started = true;
	menu.classList.add("open");
	setTimeout(() => select(0, false), 600); // after the buttons have come in
	sparkLoop();
	fullscreenAtFirstClick();
}

// The page was opened without "Click to start" (index.html?menu, ?lobby, ?match): the first click anywhere turns
// fullscreen on (the click still does what it was for, like opening a menu button). main.js uses it for ?match too.
export function fullscreenAtFirstClick() {
	document.addEventListener("pointerdown", () => {
		if (!document.fullscreenElement && window.self === window.top) document.documentElement.requestFullscreen?.().catch(() => {});
	}, { once: true });
}

// Shows the menu (open, not the title again) and makes it usable.
export function showMenu() {
	showScreen("menu-screen");
	leaving = false;
	items.forEach((item) => item.classList.remove("chosen"));
	document.getElementById("sign-in-go").classList.remove("chosen");
	closeSignIn(false);
}

function onKey(event) {
	if (menu.hidden) return; // another screen is showing: its keys aren't ours
	// While Sign in is open, the keys are for typing. Esc goes one step back (Enter sends the form by itself).
	if (signing) {
		if (event.key === "Escape") stepBack();
		return;
	}
	if (!started) {
		if (event.key === "Enter" || event.key === " ") start();
		return;
	}
	if (leaving) return;
	if (event.key === "ArrowDown") select((selected + 1) % items.length);
	if (event.key === "ArrowUp") select((selected - 1 + items.length) % items.length);
	if (event.key === "Enter" || event.key === " ") {
		event.preventDefault();
		choose(selected);
	}
}

// ---------- The buttons ----------

// Puts the layers inside a button, around its words (see "ONE BUTTON" in css/menu.css). The HTML stays short:
// <button class="menu-item">Codex</button> is enough.
function dressButton(button) {
	const words = button.textContent.trim();
	button.innerHTML = `
		<span class="glow"></span>
		<span class="beam"></span>
		<span class="star left"><i></i></span>
		<span class="star right"><i></i></span>
		<span class="plate"></span>
		<span class="rim"></span>
		<span class="line"></span>
		<span class="face">
			<span class="fire"></span>
			<span class="shine"></span>
			<span class="gem left"></span>
			<span class="label"></span>
			<span class="gem right"></span>
		</span>`;
	button.querySelector(".label").textContent = words;
	button.dataset.name = words;
}

// ---------- The title ----------

// The first click: fullscreen, a sound, a burst, and the menu.
function start() {
	if (started) return;
	started = true;
	if (window.self === window.top) document.documentElement.requestFullscreen?.().catch(() => {});
	playSound("round1_start");
	menu.classList.add("open");
	sparkBurst(960, 540, 44, { spreadX: 520, up: 460, down: 160, life: 1.8 });
	setTimeout(() => select(0, false), 950);
	sparkLoop();
}

// ---------- The menu ----------

// Sets a button on fire and says what it does under the menu.
function select(index, sound = true) {
	if (index === selected) return;
	selected = index;
	items.forEach((item, i) => item.classList.toggle("selected", i === index));
	desc.textContent = items[index].dataset.desc;
	desc.classList.remove("changed");
	void desc.offsetWidth; // starts the fade-in again (the browser has to notice the class was gone)
	desc.classList.add("changed");
	if (sound) playSound("card");
	sparksFrom(items[index], 6, 1);
}

// Opens a button: a screen (data-screen), Sign in first (data-sign-in), or "coming soon".
function choose(index) {
	const item = items[index];
	// Multiplayer: straight to the lobby if someone is already signed in, otherwise Sign in first.
	if ("signIn" in item.dataset) {
		if (!player) return openSignIn(item);
		leaving = true;
		playSound("menu_buy");
		item.classList.add("chosen");
		setTimeout(() => openScreen(item.dataset.screen), 500);
		return;
	}
	if (item.dataset.screen) {
		leaving = true;
		playSound("menu_buy");
		item.classList.add("chosen");
		sparksFrom(item, 30, 2.2);
		setTimeout(() => openScreen(item.dataset.screen), 500);
		return;
	}
	playSound("discard");
	item.classList.remove("no");
	void item.offsetWidth;
	item.classList.add("no");
	toast(`${item.dataset.soon}: coming soon.`);
}

function toast(text) {
	const box = document.getElementById("menu-toast");
	box.textContent = text;
	box.hidden = false;
	clearTimeout(toast.timer);
	toast.timer = setTimeout(() => (box.hidden = true), 2000);
}

// ---------- Sparks ----------
// Positions are in design pixels (the 1920 x 1080 frame), like every size in the CSS. Math.random is fine here:
// sparks are only for the eye, never part of a match.

function spark(x, y, dx, dy, life, size) {
	const el = document.createElement("span");
	el.className = "spark";
	el.style.left = `calc(${x} * var(--px))`;
	el.style.top = `calc(${y} * var(--px))`;
	el.style.width = el.style.height = `calc(${size} * var(--px))`;
	el.style.setProperty("--dx", `calc(${dx} * var(--px))`);
	el.style.setProperty("--dy", `calc(${dy} * var(--px))`);
	el.style.setProperty("--life", `${life}s`);
	el.addEventListener("animationend", () => el.remove());
	document.getElementById("sparks").append(el);
}

const between = (low, high) => low + Math.random() * (high - low);

// Many sparks at once, thrown out from one point.
function sparkBurst(x, y, count, { spreadX, up, down, life }) {
	for (let i = 0; i < count; i++) {
		spark(x + between(-60, 60), y + between(-30, 30), between(-spreadX, spreadX), between(-up, down), between(life * 0.55, life), between(2, 5));
	}
}

// Sparks from a button: from anywhere along its top half, flying up. power: how far they go.
function sparksFrom(button, count, power) {
	const frame = menu.getBoundingClientRect();
	if (frame.width === 0) return; // the menu isn't showing
	const scale = frame.width / 1920; // screen pixels per design pixel
	const box = button.getBoundingClientRect();
	for (let i = 0; i < count; i++) {
		const x = (box.left - frame.left + between(0.12, 0.88) * box.width) / scale;
		const y = (box.top - frame.top + between(0.15, 0.5) * box.height) / scale;
		spark(x, y, between(-40, 40) * power, between(-160, -60) * power, between(0.8, 1.5), between(2, 4));
	}
}

// While a button is chosen, it keeps throwing a spark now and then (only while the menu is on the screen).
function sparkLoop() {
	if (selected >= 0 && !leaving && !menu.hidden && !document.hidden) sparksFrom(items[selected], 1, 1);
	setTimeout(sparkLoop, 130);
}

// The embers drifting up behind everything.
function makeEmbers() {
	const box = document.getElementById("embers");
	for (let i = 0; i < 34; i++) {
		const ember = document.createElement("span");
		ember.className = "ember";
		const size = 2 + Math.random() * 4;
		ember.style.width = ember.style.height = `calc(${size} * var(--px))`;
		ember.style.left = `${6 + Math.random() * 88}%`;
		ember.style.setProperty("--drift", `calc(${Math.round(Math.random() * 160 - 80)} * var(--px))`);
		ember.style.animationDuration = `${9 + Math.random() * 9}s`;
		ember.style.animationDelay = `${-Math.random() * 18}s`;
		box.append(ember);
	}
}

// ---------- Sign in (Multiplayer, or the corner's Sign in) ----------
// Multiplayer asks for a nickname and a password first. "Create an account" adds a second password field.
// The accounts are real (Firebase, js/net/accounts.js). Then the lobby opens; it reads who's signed in itself.
// The corner's Sign in opens the same window; once you're in, it closes and you stay on the menu.

const signInBox = document.getElementById("sign-in");
const form = document.getElementById("sign-in-form");
const message = document.getElementById("sign-in-message");
let signing = false; // Sign in is open
let creating = false; // "Create an account" instead of "Sign in"
let busy = false; // waiting for Firebase's answer
let toLobby = false; // once you're in: on to the lobby (Multiplayer), or stay on the menu (the corner's Sign in)
let player = null; // who's signed in in this browser ({ nickname, wins, losses }), or null
let known = false; // Firebase has answered who's signed in (or couldn't be reached): the corner can say it

// The accounts code (js/net/accounts.js), loaded the first time it's needed. null: it couldn't be loaded (offline).
let accountsLoading = null;
function accounts() {
	if (!accountsLoading) accountsLoading = import("../net/accounts.js").catch(() => null);
	return accountsLoading;
}

// Which field each kind of account problem belongs to (to put its red edge on).
const PROBLEM_FIELDS = { nickname: "nickname-field", taken: "nickname-field", password: "password-field", wrong: "password-field" };

function setupSignIn() {
	// Ask Firebase, in the background, whether someone is still signed in from last time. It answers again after
	// every sign in and sign out: the corner shows who it is.
	// No connection: the corner offers Sign in anyway (the window then says there's no connection).
	accounts().then((net) => {
		if (!net) {
			known = true;
			return showAccount();
		}
		net.onPlayerChange((signedIn) => {
			player = signedIn;
			known = true;
			showAccount();
		});
	});
	document.getElementById("menu-sign-out").addEventListener("click", signOut);
	document.getElementById("menu-sign-in").addEventListener("click", () => {
		if (!leaving && !signing) openSignIn(null);
	});

	form.addEventListener("submit", async (event) => {
		event.preventDefault(); // the page stays: we decide what happens
		if (leaving || busy) return;
		const wrong = problem();
		if (wrong) return refuse(...wrong);

		const nickname = document.getElementById("nickname").value.trim();
		const password = document.getElementById("password").value;
		busy = true;
		showMessage(creating ? "Making your account..." : "Logging in...", true);
		const net = await accounts();
		if (!net) {
			busy = false;
			return refuse("nickname-field", "No connection: online play needs the internet.");
		}
		try {
			player = creating ? await net.signUp(nickname, password) : await net.signIn(nickname, password);
		} catch (error) {
			busy = false;
			return refuse(PROBLEM_FIELDS[error.code] || "nickname-field", error.message);
		}
		playSound("menu_buy");
		showMessage(creating ? `Account made. Welcome, ${player.nickname}!` : `Welcome back, ${player.nickname}!`, true);
		const go = document.getElementById("sign-in-go");
		go.classList.add("chosen");
		showAccount();
		// From the corner's Sign in: the window closes and you stay on the menu (busy until then: no second send).
		if (!toLobby) {
			setTimeout(() => {
				busy = false;
				go.classList.remove("chosen");
				closeSignIn(false);
			}, 900);
			return;
		}
		// From Multiplayer: on to the lobby.
		busy = false;
		leaving = true;
		setTimeout(() => openScreen("lobby-screen"), 900);
	});
	// Step 1: the two buttons. The mouse moves the glow from one to the other; a click opens that form.
	const choices = [document.getElementById("choose-create"), document.getElementById("choose-login")];
	for (const button of choices) {
		button.addEventListener("mouseenter", () => {
			if (button.classList.contains("selected")) return;
			choices.forEach((b) => b.classList.toggle("selected", b === button));
			playSound("card");
		});
	}
	choices[0].addEventListener("click", () => showForm(true));
	choices[1].addEventListener("click", () => showForm(false));

	document.getElementById("switch-mode").addEventListener("click", () => {
		playSound("card");
		setMode(!creating);
		document.getElementById("nickname").focus();
	});
	document.getElementById("sign-in-back").addEventListener("click", stepBack);
	// A click on the dark space around the card closes it too.
	signInBox.addEventListener("click", (event) => {
		if (event.target === signInBox && !leaving) closeSignIn();
	});
}

// The top right corner: "Signed in as DuneWalker · Sign out", or a Sign in button when nobody is signed in.
// Nothing until Firebase has answered (a signed-in player would otherwise see "Sign in" flash for a moment).
function showAccount() {
	document.getElementById("menu-account").hidden = !known;
	document.getElementById("menu-signed-in").hidden = !player;
	document.getElementById("menu-sign-out").hidden = !player;
	document.getElementById("menu-sign-in").hidden = Boolean(player);
	if (player) document.getElementById("menu-account-name").textContent = player.nickname;
}

// SIGN OUT: Firebase forgets the sign-in in this browser. The corner shows Sign in again, and the next click on
// Multiplayer asks to log in again.
async function signOut() {
	if (leaving || busy) return;
	const net = await accounts();
	if (!net) return;
	const name = player ? player.nickname : "";
	try {
		await net.signOut();
	} catch {
		return toast("No connection: try again.");
	}
	player = null; // (onPlayerChange says it too, a moment later)
	showAccount();
	playSound("discard");
	toast(name ? `Signed out. See you, ${name}!` : "Signed out.");
}

// Opens on step 1: "Create new account" or "Log in". item: the Multiplayer button (then the lobby comes next), or
// null for the corner's Sign in (then you stay on the menu).
function openSignIn(item) {
	signing = true;
	toLobby = Boolean(item);
	document.getElementById("sign-in-kicker").textContent = item ? "Multiplayer" : "Your account";
	playSound("explaining");
	showChoice();
	signInBox.hidden = false;
}

// Step 1: the two buttons (Create new account glowing first).
function showChoice() {
	document.getElementById("sign-in-choice").hidden = false;
	form.hidden = true;
	document.getElementById("sign-in-title").textContent = "Play online";
	document.getElementById("sign-in-lead").hidden = false;
	document.getElementById("sign-in-back").textContent = "‹ Back to the menu";
	document.getElementById("choose-create").classList.add("selected");
	document.getElementById("choose-login").classList.remove("selected");
}

// Step 2: the form, for a new account (create = true) or to log in.
function showForm(create) {
	playSound("card");
	document.getElementById("sign-in-choice").hidden = true;
	document.getElementById("sign-in-lead").hidden = true;
	form.reset();
	form.hidden = false;
	setMode(create);
	document.getElementById("sign-in-back").textContent = "‹ Back";
	setTimeout(() => document.getElementById("nickname").focus(), 50);
}

// "‹ Back" and Esc: from the form back to the two buttons; from the two buttons, close.
function stepBack() {
	if (busy || leaving) return;
	if (!form.hidden) {
		playSound("discard");
		showChoice();
	} else {
		closeSignIn();
	}
}

function closeSignIn(sound = true) {
	if (!signing) return;
	signing = false;
	signInBox.hidden = true;
	if (sound) playSound("discard");
}

// Sign in, or Create an account: the title, the second password field, the button and the link change.
function setMode(create) {
	creating = create;
	document.getElementById("sign-in-title").textContent = create ? "New account" : "Log in";
	document.getElementById("password2-field").hidden = !create;
	document.getElementById("password").autocomplete = create ? "new-password" : "current-password";
	document.querySelector("#sign-in-go .label").textContent = create ? "Create account" : "Log in";
	document.getElementById("switch-text").textContent = create ? "Already have an account?" : "New here?";
	document.getElementById("switch-mode").textContent = create ? "Log in" : "Create an account";
	showMessage("");
}

// What's wrong with what was typed: [the field, the message], or null when it's all fine.
function problem() {
	const nickname = document.getElementById("nickname").value.trim();
	const password = document.getElementById("password").value;
	// The most likely mix-up: typing an email address (the reminder under the field says it too).
	if (nickname.includes("@")) return ["nickname-field", "Use a game nickname here, not your email (for example DuneWalker)."];
	if (!/^[A-Za-z0-9_]{3,16}$/.test(nickname)) return ["nickname-field", "Nickname: 3 to 16 letters, numbers or _ (no spaces)."];
	// Any password, any length (your rule, 2026-11-18). Only an empty one is refused.
	if (password.length === 0) return ["password-field", "Type a password (any length)."];
	if (creating && document.getElementById("password2").value !== password) return ["password2-field", "The two passwords are not the same."];
	return null;
}

// A wrong answer: the message, the field's red edge, the card shakes its head.
function refuse(field, text) {
	showMessage(text);
	document.getElementById(field).classList.add("bad");
	document.querySelector(`#${field} input`).focus();
	playSound("discard");
	const card = document.getElementById("sign-in-card");
	card.classList.remove("no");
	void card.offsetWidth; // restarts the shake, even on a second try
	card.classList.add("no");
}

function showMessage(text, welcome = false) {
	message.textContent = text;
	message.classList.toggle("welcome", welcome);
	document.querySelectorAll("#sign-in .field").forEach((field) => field.classList.remove("bad"));
}

// THE GAME'S VERSION in the bottom left corner (2026-11-29): the same fingerprint of the rules files that online
// matches compare (js/net/online.js, gameVersion). Two screens showing the same version play the same game. It comes
// with the online code, so without internet the corner stays empty (single player doesn't need it).
function showVersion() {
	const box = document.getElementById("menu-version");
	import("../net/online.js")
		.then((net) => net.gameVersion())
		.then((version) => {
			box.textContent = `Version ${version}`;
			box.hidden = false;
		})
		.catch(() => {}); // no internet: no version shown
}
