// WHICH ICON GOES WITH WHAT. The card factory reads these tables. To use a new icon, put the file in
// assets/icons/ and write its file name here. null = no icon yet: the card shows a placeholder symbol.

// Row icons: which row a card goes in.
export const ROW_ICONS = {
	close: "card_row_close.png",
	ranged: "card_row_ranged.png",
	siege: "card_row_siege.png",
};

// Ability icons: one per ability in core/abilities.js.
export const ABILITY_ICONS = {
	summon: null,
	revive: null,
	spy: null,
	reveal: null,
	steal: null,
};

// What a card shows while its ability has no icon yet.
export const ABILITY_PLACEHOLDERS = { summon: "📯", revive: "✨", spy: "🕵️", reveal: "👁️", steal: "🖐️" };
