// THE FACTIONS (docs/rules.md, section 8). A card belongs to one of these through its `faction` field in
// cards.js, or to "neutral": neutral cards and leaders can go in every faction's deck.
//   name         what players see (the deck builder's title, the faction picker)
//   perk         the id of the faction's perk: what it does is in core/perks.js (2026-11-29, the user's perks).
//                null: no perk yet
//   perkName     the perk's name, for the banners in a match
//   description  one line under the name: the perk, as the deck builder, the faction picker and the codex show it
// The id on the left is what cards.js writes in `faction` (e.g. faction: "mesopotamia").
// The names are yours (2026-11-08). The Kurds' perk isn't decided yet.
export const FACTIONS = {
	mesopotamia: {
		name: "Old Mesopotamia",
		perk: "hammurabi",
		perkName: "Code of Hammurabi",
		description: "Code of Hammurabi: you win tied rounds. When you do, you look at the top 3 cards of your deck and keep 1.",
	},
	arabs: {
		name: "Arabs",
		perk: "raiders",
		perkName: "Desert Raiders",
		description: "Desert Raiders: when you win a round, you draw 1 card, the spoils of the raid.",
	},
	monsters: {
		name: "Monsters",
		perk: "restless",
		perkName: "Restless Shapeshifters",
		description: "Restless Shapeshifters: after each round, one random unit stays on your board. Once per match, if it's a shapeshifter, it can change shape, and you swap a card in your hand for a random card from your deck.",
	},
	kurds: {
		name: "Kurds",
		perk: null,
		perkName: "",
		description: "Faction perk: coming soon.",
	},
};
