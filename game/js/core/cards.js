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
//   group    cards with the same group are "related": Summon brings them all, e.g. "ghouls"
//   image    the picture's file name in assets/sm/, e.g. "archer.jpg" (about 7:10, like 350 x 500)
//   count    how many copies the player owns: the most they can put in one deck (the deck builder shows it under
//            each card). A whole number for units and specials, empty for leaders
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
		count: 3,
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
		count: 3,
		quote: "The desert belongs to those who cross it.",
	},
	
	AssyrinSpearman:{
		name:"spearnabenfetry",
		faction: "mesopotamia",
		type: "unit",
		row:"close",
		power: 1,
		ability: "",
		group: "",
		image: "Assyrian Spearman.png",
		count: 2,
		quote: "One breath. One arrow.",

	} ,


	archer: {
		name: "Archer",
		faction: "neutral",
		type: "unit",
		row: "ranged",
		power: 4,
		ability: "",
		group: "",
		image: "",
		count: 3,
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
		count: 3,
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
		count: 1,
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
		count: 3,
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
		count: 2,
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
		count: 3,
		quote: "He sells every secret twice.",
	},

	// BUFF UNITS: every other unit in their row counts +1 (one for each row, so every weather can be tried).
	war_drummer: {
		name: "War Drummer",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 3,
		ability: "buff",
		group: "",
		image: "",
		count: 2,
		quote: "When the drums speak, the line stands taller.",
	},
	battle_poet: {
		name: "Battle Poet",
		faction: "neutral",
		type: "unit",
		row: "ranged",
		power: 2,
		ability: "buff",
		group: "",
		image: "",
		count: 3,
		quote: "A verse carries further than any arrow.",
	},
	siege_master: {
		name: "Siege Master",
		faction: "neutral",
		type: "unit",
		row: "siege",
		power: 4,
		ability: "buff",
		group: "",
		image: "",
		count: 2,
		quote: "Every stone knows where it must fall.",
	},

	// SAMPLE cards for Summon, Bond and Resurrection (added 2026-11-14, so the abilities can be played).
	// Replace them with your own, or change the name, power and picture. docs/abilities-demo.md explains each ability.

	// SUMMON (Gwent's Muster): play one Ghoul, and every other card of the group "ghouls" comes out of your hand
	// and your deck.
	ghoul: {
		name: "Ghoul",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 3,
		ability: "summon",
		group: "ghouls",
		image: "",
		count: 3,
		quote: "Where there is one, count again.",
	},
	// BOND (Gwent's Tight Bond): Shield Brothers in the same row count double, three of them triple.
	shield_brother: {
		name: "Shield Brother",
		faction: "neutral",
		type: "unit",
		row: "close",
		power: 4,
		ability: "bond",
		group: "brothers",
		image: "",
		count: 3,
		quote: "My shield covers his side. His covers mine.",
	},
	// RESURRECTION (Gwent's Medic): choose a unit in your discard pile, it is played at once.
	hakim: {
		name: "Hakim",
		faction: "neutral",
		type: "unit",
		row: "siege",
		power: 2,
		ability: "resurrection",
		group: "",
		image: "",
		count: 2,
		quote: "Not every wound is the end.",
	},

	// THE GENIE (SAMPLE): only for Monsters. A special card with no power: it grants one of three wishes, paid
	// for by sacrificing your own units (the wishes and their costs: WISHES in abilities.js).
	genie: {
		name: "Genie",
		faction: "monsters",
		type: "special",
		row: "",
		power: "",
		ability: "wish",
		group: "",
		image: "",
		count: 1,
		quote: "Three wishes. None of them free.",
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
		count: 3,
		quote: "When it sounds, every blade answers.",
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
	sunstroke: {
		name: "Sunstroke",
		faction: "neutral",
		type: "special",
		row: "",
		power: "",
		ability: "sunstroke",
		group: "",
		image: "",
		count: 3,
		quote: "By noon, even the shields are too hot to hold.",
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
