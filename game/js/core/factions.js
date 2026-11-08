// THE FACTIONS (docs/rules.md, section 8). A card belongs to one of these through its `faction` field in
// cards.js, or to "neutral": neutral cards and leaders can go in every faction's deck.
//   name         what players see (the deck builder's title, the faction picker)
//   description  one line under the name: the faction's idea or its perk
// SAMPLE: the 4 factions from your notes (2026-10-31), with placeholder text. Change them freely; the id on the
// left is what cards.js writes in `faction` (e.g. faction: "jinn").
export const FACTIONS = {
	babylonian: {
		name: "Babylonian & Sumerian",
		description: "Faction perk: coming soon.",
	},
	arab: {
		name: "Arab",
		description: "Faction perk: coming soon.",
	},
	jinn: {
		name: "Jinn",
		description: "Faction perk: coming soon.",
	},
	kurdish: {
		name: "Kurdish",
		description: "Faction perk: coming soon.",
	},
};
