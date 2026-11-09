// THE FACTIONS (docs/rules.md, section 8). A card belongs to one of these through its `faction` field in
// cards.js, or to "neutral": neutral cards and leaders can go in every faction's deck.
//   name         what players see (the deck builder's title, the faction picker)
//   description  one line under the name: the faction's idea or its perk
// The id on the left is what cards.js writes in `faction` (e.g. faction: "mesopotamia").
// The names are yours (2026-11-08); the descriptions are placeholders until you have the perks.
export const FACTIONS = {
	mesopotamia: {
		name: "Old Mesopotamia",
		description: "Faction perk: coming soon.",
	},
	arabs: {
		name: "Arabs",
		description: "Faction perk: coming soon.",
	},
	monsters: {
		name: "Monsters",
		description: "Faction perk: coming soon.",
	},
	kurds: {
		name: "Kurds",
		description: "Faction perk: coming soon.",
	},
};
