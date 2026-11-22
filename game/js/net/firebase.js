// THE CONNECTION TO FIREBASE: the one place that starts Firebase. Everything online (sign in, the lobby, the
// leaderboard, online matches) will import `auth` and `db` from here (docs/multiplayer-plan.md, "net/").
//   auth  Firebase Authentication: accounts (nickname + password; the nickname becomes a made-up address inside
//         the code, the player never sees an email: docs/multiplayer-plan.md)
//   db    Firestore: the database (open games, moves, wins)
// Firebase is loaded straight from Google's servers (the links below), like a picture from the internet: nothing
// to install, no npm. The version number is fixed on purpose, so an update on their side can't break the game.
// To use a newer version one day, change 10.12.2 in all three links at once.
// Like everything in js/net/, this is NOT part of the rules engine (core/): the engine stays offline.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// Has firebase-config.js been filled in yet? (While it still says PASTE_..., nothing online can work.)
export const configured = !Object.values(firebaseConfig).some((value) => String(value).startsWith("PASTE_"));

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
