// THE CARD FACTORY: puts a card together from three things:
//   its data     core/cards.js (name, power, row, ability, picture file name, quote)
//   its picture  assets/sm/
//   its icons    the tables just below (which icon file goes with each row and ability)
// The sizes and colors are in css/card.css.

// ICONS. To use a new icon, put the file in assets/icons/ and write its file name here.
// null (or left out) = no icon yet: the card shows a placeholder symbol.
// false = no icons on purpose: the card shows no ribbon at all, only its picture and name (the Decoy).

// Row icons: which row a card goes in.
const ROW_ICONS = {
	close: "card_row_close.png",
	ranged: "card_row_ranged.png",
	siege: "card_row_siege.png",
};

// Ability icons on UNIT cards: one per ability in core/abilities.js. The files are the reference's, for the
// abilities that work like a Gwent ability (2026-11-14). The Gwent name is on the right.
const ABILITY_ICONS = {
	summon: "card_ability_muster.png", // Muster
	resurrection: "card_ability_medic.png", // Medic
	spy: "card_ability_spy.png", // Spy
	buff: "card_ability_morale.png", // Morale Boost
	bond: "card_ability_bond.png", // Tight Bond
	reveal: null, // no Gwent twin
	steal: null, // no Gwent twin
	decoy: false,
};

// The one bigger icon a SPECIAL card shows, where a unit's power would be (like the reference's special cards).
const SPECIAL_ICONS = {
	horn: "card_special_horn.png", // Commander's Horn
	rain: "card_weather_rain.png", // Torrential Rain: the siege-row weather, the same as ours
	sandstorm: "card_weather_fog.png", // Impenetrable Fog: Gwent's ranged-row weather, the same as our Sandstorm
	sunstroke: null, // works like Biting Frost (close row), but Frost's icon is a snowflake: not used on a sun card
	wish: null, // no Gwent twin
	decoy: false,
};

// What a card shows while its ability has no icon yet.
const ABILITY_PLACEHOLDERS = {
	summon: "👥", resurrection: "✨", spy: "🕵️", reveal: "👁️", steal: "🖐️", horn: "📯",
	buff: "💪", bond: "🤝", wish: "🧞", sunstroke: "🥵", sandstorm: "🌪️", rain: "🌧️",
};

// Remembers which card each element shows, so the card view knows what was right-clicked.
const cardOf = new WeakMap();

export function getCardData(el) {
	return cardOf.get(el);
}

// power: the number the card shows. On a row, the board passes the power the card counts with right now:
// green when that's more than its own power (a horn, a buff), red when it's less (weather).
export function createCardElement(card, power = card.power) {
	const el = document.createElement("div");
	el.className = "card";
	el.dataset.uid = card.uid; // which card this is, so a click can tell the game "card 17"
	el.dataset.faction = card.faction; // picks the ribbon color in card.css
	if (card.image) el.style.backgroundImage = `url("assets/sm/${card.image}")`;

	// The faction ribbon: power (a crown for leaders), then the row icon, then the ability icon.
	// Special cards (weather, the horn) have no power or row: only their ability's bigger icon, at the top.
	// The ribbon's picture is the faction's (css/factions.css).
	const ribbon = part("div", "card-ribbon");
	if (card.type === "leader") {
		el.classList.add("leader");
		ribbon.append(part("span", "power-badge", "👑")); // leaders have no power or row
	} else if (card.type === "unit") {
		const badge = part("span", "power-badge", power);
		if (power > card.power) badge.classList.add("up");
		if (power < card.power) badge.classList.add("down");
		ribbon.append(badge);
		ribbon.append(iconBadge("row-badge", ROW_ICONS[card.row], "?"));
	}
	if (card.ability) {
		const placeholder = ABILITY_PLACEHOLDERS[card.ability] || "★";
		if (card.type === "special") ribbon.append(iconBadge("special-badge", SPECIAL_ICONS[card.ability], placeholder));
		else ribbon.append(iconBadge("ability-badge", ABILITY_ICONS[card.ability], placeholder));
	}

	// Name and quote at the bottom (small cards hide the quote).
	const text = part("div", "card-text");
	text.append(part("div", "card-name", card.name));
	if (card.quote) text.append(part("div", "card-quote", `"${card.quote}"`));

	if (ABILITY_ICONS[card.ability] === false) el.append(text); // no ribbon, no icons
	else el.append(ribbon, text);
	cardOf.set(el, card);
	return el;
}

// THE BACK OF A CARD: what you see of a card you're not allowed to look at (the opponent's hand), or of one
// flying face down out of a deck. It keeps the card's uid, so the animations can follow it, and the owner's
// faction, which picks its color and emblem (css/factions.css). It doesn't know anything else about its card:
// getCardData gives nothing for it, so a right-click on it shows nothing.
export function createCardBack(uid, faction) {
	const el = document.createElement("div");
	el.className = "card card-back";
	if (uid !== null) el.dataset.uid = uid;
	el.dataset.faction = faction;
	return el;
}

// A round badge showing an icon file from assets/icons/, or the placeholder while there's no file.
function iconBadge(className, iconFile, placeholder) {
	if (!iconFile) return part("span", className, placeholder);
	const badge = part("span", `${className} has-icon`);
	badge.style.backgroundImage = `url("assets/icons/${iconFile}")`;
	return badge;
}

// One piece of a card: an element with a class and some text.
function part(tag, className, text = "") {
	const el = document.createElement(tag);
	el.className = className;
	el.textContent = text;
	return el;
}
