// WRITE YOUR CARDS HERE. Every card is a block with the same fields in the same order.
// To add a card: copy a block, give it a new id, change the values. Leave a field empty ("") when it doesn't apply.
// create-card.js checks every card when the game loads (mistakes show in the Console, F12).
//   name     what players see
//   faction  the card's faction ("neutral" for now)
//   type     "unit" (goes on a row), "leader" (leader slot) or "special" (weather cards)
//   row      "close", "ranged" or "siege": the row it goes in (this picks its row icon). Empty for leaders and specials
//   power    a number, like 5. Empty for leaders and specials
//   ability  an ability id from abilities.js (this picks its ability icon), or empty
//   group    cards with the same group are "related": Summon brings them all, e.g. "ghouls"
//   image    the picture's file name in assets/sm/, e.g. "archer.jpg" (about 7:10, like 350 x 500)
//   count    how many copies the player owns: the most they can put in one deck. Empty for now; the deck builder will use it
//   quote    a short line under the name in the card view
// SAMPLE cards: replace them with your own design.

// The three rows a unit can go in. Other files use this list instead of writing their own.
export const ROWS = ["close", "ranged", "siege"];

export const CARDS = {
	swordsman: {
		name: "Swordsman",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 8,
		ability: "",
		group: "",
		image: "lyria_rivia_caldwell.jpg",
		count: "",
		quote: "Steel remembers every oath.",
	},
	camel_rider: {
		name: "Camel Rider",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 5,
		ability: "",
		group: "",
		image: "",
		count: "",
		quote: "The desert belongs to those who cross it.",
	},
	ghoul: {
		name: "Ghoul",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 4,
		ability: "summon",
		group: "ghouls",
		image: "",
		count: "",
		quote: "It wears the face of the last traveler it ate.",
	},
	archer: {
		name: "Archer",
		faction: "neutral",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "",
		group: "",
		image: "",
		count: "",
		quote: "One breath. One arrow.",
	},
	falconer: {
		name: "Falconer",
		faction: "neutral",
		type: "unit",
		row: "ranged",
		power: 2,
		ability: "reveal",
		group: "",
		image: "",
		count: "",
		quote: "My eyes fly higher than any wall.",
	},
	roc: {
		name: "Roc",
		faction: "neutral",
		type: "unit",
		row: "ranged",
		power: 7,
		ability: "",
		group: "",
		image: "",
		count: "",
		quote: "Its shadow alone can darken a city.",
	},
	catapult: {
		name: "Catapult",
		faction: "neutral",
		type: "unit",
		row: "siege",
		power: 6,
		ability: "",
		group: "",
		image: "",
		count: "",
		quote: "Walls are only promises made of stone.",
	},
	ifrit: {
		name: "Ifrit",
		faction: "neutral",
		type: "unit",
		row: "siege",
		power: 8,
		ability: "",
		group: "",
		image: "",
		count: "",
		quote: "Born of fire, bound by no lamp.",
	},
	informant: {
		name: "Informant",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 3,
		ability: "spy",
		group: "",
		image: "",
		count: "",
		quote: "He sells every secret twice.",
	},

	// SPECIAL CARDS: no row and no power; their ability is the whole card (weather, the horn).
	war_horn: {
		name: "War Horn",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "horn",
		group: "",
		image: "",
		count: "",
		quote: "When it sounds, every blade answers.",
	},

	// LEADERS: one per deck, in the leader slot. Their ability works once per match (docs/rules.md, section 9).
	scheherazade: {
		name: "Scheherazade",
		faction: "neutral",
		type: "leader",
		row: "",
		power: "",
		ability: "reveal",
		group: "",
		image: "",
		count: "",
		quote: "Shall I tell you one more story?",
	},
	shahryar: {
		name: "Shahryar",
		faction: "neutral",
		type: "leader",
		row: "",
		power: "",
		ability: "steal",
		group: "",
		image: "",
		count: "",
		quote: "A king listens only to victory.",
	},
};
