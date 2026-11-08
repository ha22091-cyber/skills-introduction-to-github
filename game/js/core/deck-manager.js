// THE DECK MANAGER: your saved decks, kept in the browser (localStorage) until accounts exist (Firebase later,
// then this swaps to Firestore and decks follow the player instead of the browser). Data and logic only, no
// HTML, like everything in core/. The deck rules themselves (checkDeck, MIN_UNITS, MAX_SPECIALS) stay in deck.js;
// this file only stores and retrieves named deck lists.
const STORAGE_KEY = "aom-decks";

// Every saved deck, by name: { "My deck": { name, leader, cards }, ... }. Empty object if there are none yet,
// or if localStorage can't be read (private browsing, or a browser setting).
export function loadDecks() {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
	} catch {
		return {};
	}
}

export function saveDeck(deckList) {
	const decks = loadDecks();
	decks[deckList.name] = deckList;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
}

export function deleteDeck(name) {
	const decks = loadDecks();
	delete decks[name];
	localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
}
