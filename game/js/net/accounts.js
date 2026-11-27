// ACCOUNTS: sign up, sign in, sign out, with a NICKNAME and a PASSWORD only (docs/multiplayer-plan.md).
// Uses js/net/firebase.js (the connection). Nothing on the screen yet calls these: the menu's Sign in
// (js/ui/main-menu.js) will, once firebase-test.html is all green.
//
// TWO TRICKS, invisible to the player (your rules, 2026-11-18):
//   1. No email. Firebase's accounts need an email-shaped login, so the nickname becomes a made-up address inside
//      the code: "DuneWalker" -> "dunewalker@aom.local". Small letters, so DuneWalker and dunewalker are the same
//      account, and Firebase itself makes sure no two players get the same nickname.
//   2. Any password length. Firebase refuses passwords under 6 characters, so the code adds the same fixed ending
//      to every password before sending it ("ab12" -> "ab12#aom-key").
//      NEVER CHANGE PASSWORD_ENDING once real accounts exist: every old password would stop working.
//
// WHAT'S STORED, in Firestore (the database):
//   players/{uid}   { nickname: "DuneWalker", wins: 0, losses: 0, createdAt }
//                   uid = the account's id, made by Firebase. Everyone can read it (the leaderboard); only its own
//                   player can change it, and only wins / losses, by 1 at a time (firebase/firestore.rules).
//
// Every function here either works, or throws an AccountError whose message can be shown to the player as it is
// ("That nickname is taken.", "Wrong nickname or password.", ...).
import { auth, db, configured } from "./firebase.js";
import {
	createUserWithEmailAndPassword,
	signInWithEmailAndPassword,
	signOut as firebaseSignOut,
	onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const EMAIL_DOMAIN = "aom.local"; // the made-up addresses' ending (it never receives mail)
const PASSWORD_ENDING = "#aom-key"; // added to every password (see the top). NEVER change it once accounts exist

// The nickname rule, the same as the Sign in screen's: 3 to 16 letters, numbers or _.
export const NICKNAME_RULE = /^[A-Za-z0-9_]{3,16}$/;

// An error with a message for the player. code: a short name for the code to check ("taken", "wrong", ...).
export class AccountError extends Error {
	constructor(code, message) {
		super(message);
		this.code = code;
	}
}

const addressOf = (nickname) => `${nickname.toLowerCase()}@${EMAIL_DOMAIN}`;
const secretOf = (password) => password + PASSWORD_ENDING;

// A NEW ACCOUNT. Gives back the player: { uid, nickname, wins, losses }. Signed in right away.
export async function signUp(nickname, password) {
	checkInput(nickname, password);
	let user;
	try {
		user = (await createUserWithEmailAndPassword(auth, addressOf(nickname), secretOf(password))).user;
	} catch (error) {
		throw playerError(error);
	}
	return makeProfile(user.uid, nickname);
}

// SIGN IN to an existing account. Gives back the player: { uid, nickname, wins, losses }.
export async function signIn(nickname, password) {
	checkInput(nickname, password);
	let user;
	try {
		user = (await signInWithEmailAndPassword(auth, addressOf(nickname), secretOf(password))).user;
	} catch (error) {
		throw playerError(error);
	}
	// If making the profile failed at sign-up (the connection dropped), make it now.
	return (await loadPlayer(user.uid)) || makeProfile(user.uid, nickname);
}

export async function signOut() {
	await firebaseSignOut(auth);
}

// Calls back(player) now and every time someone signs in or out: player = { uid, nickname, wins, losses }, or null
// when nobody is signed in. Firebase remembers the sign-in in this browser, so after a reload the player is still
// signed in (the Sign in screen can be skipped). Gives back a function that stops listening.
export function onPlayerChange(back) {
	if (!configured) {
		back(null);
		return () => {};
	}
	// If the profile can't be loaded (no internet), back(null, error): the caller can tell "not signed in" from
	// "couldn't check". (Before, nothing was called at all and a screen could wait forever.)
	return onAuthStateChanged(auth, async (user) => {
		let player = null;
		try {
			player = user ? await loadPlayer(user.uid) : null;
		} catch (error) {
			console.error(error);
			return back(null, error);
		}
		back(player);
	});
}

// A player's profile from the database, or null.
export async function loadPlayer(uid) {
	const snapshot = await getDoc(doc(db, "players", uid));
	return snapshot.exists() ? { uid, ...snapshot.data() } : null;
}

// ---------- Inside ----------

function checkInput(nickname, password) {
	if (!configured) throw new AccountError("offline", "Online play isn't set up yet (js/net/firebase-config.js).");
	if (!NICKNAME_RULE.test(nickname)) throw new AccountError("nickname", "Nickname: 3 to 16 letters, numbers or _ (no spaces).");
	if (!password) throw new AccountError("password", "Type a password (any length).");
}

// The new player's profile: wins and losses start at 0 (the rules refuse anything else).
async function makeProfile(uid, nickname) {
	const player = { nickname, wins: 0, losses: 0 };
	try {
		await setDoc(doc(db, "players", uid), { ...player, createdAt: serverTimestamp() });
	} catch (error) {
		throw playerError(error);
	}
	return { uid, ...player };
}

// Firebase's error codes, in the player's words.
function playerError(error) {
	const messages = {
		"auth/email-already-in-use": ["taken", "That nickname is taken. Choose another one."],
		// Firebase gives the same answer for "no such account" and "wrong password" (so nobody can find out which
		// nicknames exist): the message covers both, and points new players to Create an account.
		"auth/invalid-credential": ["wrong", "Wrong nickname or password. New here? Create an account first."],
		"auth/wrong-password": ["wrong", "Wrong nickname or password. New here? Create an account first."],
		"auth/user-not-found": ["wrong", "No account with this nickname yet. Click \"Create an account\" below."],
		"auth/too-many-requests": ["busy", "Too many tries. Wait a minute, then try again."],
		"auth/network-request-failed": ["offline", "No connection to the internet."],
		"auth/operation-not-allowed": ["setup", "Accounts are switched off in Firebase (Email/Password)."],
		"permission-denied": ["setup", "The database said no (its rules). Check firebase/firestore.rules."],
		unavailable: ["offline", "No connection to the database."],
	};
	const [code, message] = messages[error.code] || ["unknown", `Something went wrong (${error.code || error.message}).`];
	return new AccountError(code, message);
}
