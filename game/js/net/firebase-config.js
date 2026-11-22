// YOUR FIREBASE PROJECT'S ADDRESS: paste the firebaseConfig block from the Firebase console here.
// Where to find it: console.firebase.google.com > your project > the gear (Project settings) > "Your apps".
// No app there yet? Click the </> button ("Web"), give it a nickname, DON'T tick Firebase Hosting, Register.
// Firebase then shows a block that starts with   const firebaseConfig = {   : copy the lines INSIDE the { }
// and replace the PASTE_... lines below with them (keep "export const firebaseConfig = {" and the "};").
//
// Is it secret? No. These values only say WHICH project to talk to; every website using Firebase shows them to
// its visitors. What protects the data are the Firestore rules (set in the console), not this file. So it's fine
// in the GitHub repository, and fine to paste in the chat.
//
// Then open firebase-test.html with Live Server: it checks the connection and says what's missing.
export const firebaseConfig = {
	apiKey: "AIzaSyDqa9vvC-K-HP4eV_Q2WHHTVA75FBMP03M",
	authDomain: "age-of-mythology.firebaseapp.com",
	projectId: "age-of-mythology",
	storageBucket: "age-of-mythology.firebasestorage.app",
	messagingSenderId: "1025494347478",
	appId: "1:1025494347478:web:47593f17399fd3d6752377",
};
