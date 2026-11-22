// WRITE YOUR CARDS HERE. Every card is a block with the same fields in the same order.
// To add a card: copy a block, give it a new id, change the values. Leave a field empty ("") when it doesn't apply.
// create-card.js checks every card when the game loads (mistakes show in the Console, F12).
// The full guide (every field, type, row, faction and ability): docs/cards-guide.md
//   name     what players see
//   faction  a faction id from factions.js: "mesopotamia", "arabs", "monsters" or "kurds".
//            Or "neutral": the card belongs to no faction, and every faction's deck can use it
//   type     "unit" (goes on a row), "leader" (leader slot) or "special" (weather and the horn)
//   row      "close", "ranged" or "siege": the row it goes in (this picks its row icon). Empty for leaders and specials
//   power    a number, like 5. Empty for leaders and specials
//   ability  an ability id from abilities.js (this picks its ability icon), or empty
//   group    cards with the same group are "related": Summon brings them all, e.g. "ghouls". Each member of a
//            Summon group is its own card with 1 copy, named "Group - Name", like "Ghoul - Qutrub" (docs/cards-guide.md)
//   image    the picture's file name in assets/sm/, e.g. "archer.jpg": 420 x 600 (7:10, the card's shape), small
//            letters and _ (no spaces)
//   count    how many copies the player owns: the most they can put in one deck (the deck builder shows it under
//            each card). A whole number for units and specials, empty for leaders. 0 = nobody owns it: only an
//            ability brings it into a match (the card an Avenger calls, a Shapeshifter's true form)
//   quote    a short line under the name in the card view
// Two more fields, only on the cards whose ability needs them (write them after quote):
//   summons         Avenger: the id of the card that takes its place, e.g. summons: "anqa"
//   transformsInto  Shapeshifter: the id of its true form, e.g. transformsInto: "ghoul_unveiled"
//
// CLEANED UP ON 2026-11-20: most cards without a picture are gone (Falconer, Informant, the buff units, the
// Ghouls, Shield Brother, Hakim, Qareen, Desert Rider, Anqa's Egg and the Anqa, Blood Moon, Scorch, War Horn,
// Sunstroke). Every ABILITY is still in abilities.js: give one to a new card and it works again.
// The few PLACEHOLDERS left (no picture: Camel Rider, Archer, Roc, Catapult, Ifrit, Desert Stranger, Ghoul
// Unveiled, the two leaders) are there so every faction still has the 22 units a deck needs. Replace them with
// your own cards as you make them.

// The three rows a unit can go in. Other files use this list instead of writing their own.
export const ROWS = ["close", "ranged", "siege"];

export const CARDS = {
	// ---------- NEUTRAL UNITS: every faction can use them ----------
	swordsman: {
		name: "Swordsman",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 8,
		ability: "",
		group: "",
		image: "lyria_rivia_caldwell.jpg",
		count: 3,
		quote: "Steel remembers every oath.",
	},
	// PLACEHOLDER (no picture). count 5 so a deck can reach 22 units.
	camel_rider: {
		name: "Camel Rider",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 5,
		ability: "",
		group: "",
		image: "",
		count: 5,
		quote: "The desert belongs to those who cross it.",
	},
	// PLACEHOLDER (no picture). count 5 so a deck can reach 22 units.
	archer: {
		name: "Archer",
		faction: "neutral",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "",
		group: "",
		image: "",
		count: 5,
		quote: "One breath. One arrow.",
	},
	// PLACEHOLDER (no picture).
	roc: {
		name: "Roc",
		faction: "neutral",
		type: "unit",
		row: "ranged",
		power: 7,
		ability: "",
		group: "",
		image: "",
		count: 2,
		quote: "Its shadow alone can darken a city.",
	},
	// PLACEHOLDER (no picture). count 5 so a deck can reach 22 units.
	catapult: {
		name: "Catapult",
		faction: "neutral",
		type: "unit",
		row: "siege",
		power: 6,
		ability: "",
		group: "",
		image: "",
		count: 5,
		quote: "Walls are only promises made of stone.",
	},
	// PLACEHOLDER (no picture).
	ifrit: {
		name: "Ifrit",
		faction: "neutral",
		type: "unit",
		row: "siege",
		power: 8,
		ability: "",
		group: "",
		image: "",
		count: 3,
		quote: "Born of fire, bound by no lamp.",
	},
	// SHAPESHIFTER (Gwent's Berserker), PLACEHOLDER (no picture): a card that NEEDS ACTIVATION. The Water of Life on
	// his row, or the Tablet of Destinies on him, turns him into the Ghoul Unveiled (3 -> 9).
	desert_stranger: {
		name: "Desert Stranger",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 3,
		ability: "shapeshift",
		group: "",
		image: "",
		count: 2,
		quote: "Lost, he says. Hungry, he doesn't say.",
		transformsInto: "ghoul_unveiled", // its true form
	},
	// Brought only by activating a Desert Stranger: count 0, nobody can put it in a deck. PLACEHOLDER (no picture).
	ghoul_unveiled: {
		name: "Ghoul Unveiled",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 9,
		ability: "",
		group: "",
		image: "",
		count: 0,
		quote: "The moon rose, and so did the teeth.",
	},

	// ---------- OLD MESOPOTAMIA ----------
	AssyrinSpearman:{
		name:"spearnabenfetry",
		faction: "mesopotamia",
		type: "unit",
		row:"close",
		power: 1,
		ability: "",
		group: "",
		image: "assyrian_spearman.jpg",
		count: 2,
		quote: "One breath. One arrow.",

	} ,
	// The Assyrian archer and his shield-bearer: they fought in pairs, one shooting, one covering him.
	assyrian_archer: {
		name: "Assyrian Archer",
		faction: "mesopotamia",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "",
		group: "",
		image: "assyrian_archer.jpg",
		count: 2,
		quote: "Behind his shield, I never miss.",
	},
	// AGILE: the rider with a spear and a bow, so he fits the close-combat row or the ranged row.
	assyrian_horseman: {
		name: "Assyrian Horseman",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 5,
		ability: "agile",
		group: "",
		image: "assyrian_horseman.jpg",
		count: 2,
		quote: "The spear for the charge, the bow for the chase.",
	},

	// ---------- MONSTERS ----------
	// THE BURDEN (Sindbad's Old Man of the Sea): he climbs on a unit on the opponent's close-combat row, and it loses
	// 1 power at the start of each of their turns.
	old_man_of_the_sea: {
		name: "Old Man of the Sea",
		faction: "monsters",
		type: "unit",
		row: "close",
		power: 2,
		ability: "burden",
		group: "",
		image: "old_man_of_the_sea.jpg", // Sindbad carrying the Old Man of the Sea
		count: 1,
		quote: "Carry me across the stream, kind traveller. Just this once.",
	},

	// ---------- SPECIAL CARDS: no row and no power; their ability is the whole card ----------
	// THE GENIE: a special card with no power. It grants one of three wishes, paid for by sacrificing your own units
	// (the wishes and their costs: WISHES in abilities.js).
	genie: {
		name: "Genie",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "wish",
		group: "",
		image: "genie.jpg",
		count: 1,
		quote: "Three wishes. None of them free.",
	},
	// MAJNOON, "the madman" (2026-11-20): LURED AWAY (abilities.js). Your opponent's weakest unit goes mad and walks
	// over to your side, onto the same row.
	majnoon: {
		name: "Majnoon",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "lure",
		group: "",
		image: "majnoon.jpg",
		count: 2,
		quote: "He calls the weakest by name, and they follow him into the dark.",
	},
	// THE WATER OF LIFE (2026-11-20): pick one of your rows: EVERY card there that needs activation is activated (a
	// Desert Stranger becomes the Ghoul Unveiled). Its icon is our own drawing (assets/icons/water_of_life.svg).
	// No picture yet: you're looking for one.
	water_of_life: {
		name: "Water of Life",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "transform",
		group: "",
		image: "",
		count: 2,
		quote: "One drop, and what slept in the clay remembers it was alive.",
	},
	// THE TABLET OF DESTINIES (2026-11-20): pick ONE card on your rows that needs activation: it is activated. Its icon
	// is our own drawing (assets/icons/tablet_of_destinies.svg). No picture yet: you're looking for one.
	tablet_of_destinies: {
		name: "Tablet of Destinies",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "destiny",
		group: "",
		image: "",
		count: 2,
		quote: "Whoever holds it writes what the gods must do.",
	},
	// CLEAR WEATHER (Gwent's Clear Weather): all the weather leaves the board.
	// Picture: a piece of "On the Nile" by Eugène Fromentin (1871), Art Institute of Chicago, public domain (CC0):
	// free to use, also online.
	clear_weather: {
		name: "Clear Weather",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "clear",
		group: "",
		image: "clear_weather.jpg",
		count: 3,
		quote: "The wind dropped, the clouds broke, and the armies saw each other again.",
	},
	// THE DECOY: neutral, so every faction's deck can use it. It shows no icons at all (card-factory.js).
	decoy: {
		name: "Decoy",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "decoy",
		group: "",
		image: "decoy.jpg",
		count: 3,
		quote: "Straw and an old helmet: from far away, it fights like anyone else.",
	},
	sandstorm: {
		name: "Sandstorm",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "sandstorm",
		group: "",
		image: "sandstorm.jpg",
		count: 3,
		quote: "No archer can hit what no archer can see.",
	},
	rain: {
		name: "Rain",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "rain",
		group: "",
		image: "bad_wather.jpg",
		count: 3,
		quote: "Wet ropes, heavy stones, silent catapults.",
	},

	// ---------- LEADERS: one per deck, in the leader slot. Their ability works once per match (docs/rules.md, section 9).
	// PLACEHOLDERS (no picture), kept because every deck needs a leader.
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
