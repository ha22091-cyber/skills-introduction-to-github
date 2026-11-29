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
// abilities that work like a Gwent ability (2026-11-14). The Gwent name is on the right. Since 2026-11-29 the
// abilities with no Gwent twin have our own icons: a black symbol drawn on a blank copy of the bronze frame.
const ABILITY_ICONS = {
	summon: "card_ability_muster.png", // Muster
	pack: "card_ability_pack.png", // Pack (2026-11-29, our own drawing: a clawed paw)
	resurrection: "card_ability_medic.png", // Medic
	graverobber: "card_ability_graverobber.png", // (2026-11-29, our own: a skull and a shovel)
	spy: "card_ability_spy.png", // Spy
	buff: "card_ability_morale.png", // Morale Boost
	bond: "card_ability_bond.png", // Tight Bond
	avenger: "card_ability_avenger.png", // Avenger (2026-11-16; this file is really a WebP picture with a .png name)
	shapeshift: "card_ability_berserker.png", // Berserker (2026-11-16)
	agile: "card_ability_agile.png", // Agile (2026-11-16): the two arrows. Its row badge: AGILE_ROW_ICON, below
	reveal: "card_ability_reveal.png", // (2026-11-29, our own: a hand of cards, one turned face up)
	steal: "card_ability_steal.png", // (2026-11-29, our own: the top card taken off a deck)
	crimson_flame: "card_ability_witch_hunt.png", // (2026-11-29) the reference's Witch Hunt bonfire
	possess: "card_ability_possess.png", // (2026-11-29, our own: a hooded spirit)
	burden: "card_ability_burden.png", // (2026-11-29, our own: a heavy weight, -1)
	eye: "card_ability_eye.png", // An Eye for an Eye (2026-11-29, our own: Hammurabi's scales)
	scribe: "card_ability_scribe.png", // Royal Scribe (2026-11-29, our own: a clay tablet and a reed pen)
	gardens: "card_ability_gardens.png", // Hanging Gardens (2026-11-29, our own: a terraced garden)
	decoy: false,
};

// An Agile card's ROW badge: Gwent's sword-and-bow icon, so you can see it goes on close OR ranged (like the
// reference, which shows this one and the two arrows). On the board, where it lies shows which row it took.
const AGILE_ROW_ICON = "card_row_agile.png";
// A LEGENDARY card (2026-11-29): no extra badge any more. Like Gwent's hero cards, its power sits in the reference's
// hero medallion (power_hero.png, css/card.css ".card.legendary .power-badge"), and that's what marks it.

// The one bigger icon a SPECIAL card shows, where a unit's power would be (like the reference's special cards).
const SPECIAL_ICONS = {
	horn: "card_special_horn.png", // Commander's Horn
	rain: "card_weather_rain.png", // Torrential Rain: the siege-row weather, the same as ours
	sandstorm: "card_weather_fog.png", // Impenetrable Fog: Gwent's ranged-row weather, the same as our Sandstorm
	sunstroke: "card_special_sunstroke.png", // (2026-11-29, our own: a burning sun over heat waves)
	scorch: "card_special_scorch.png", // Scorch (2026-11-16)
	clear: "card_weather_clear.png", // Clear Weather (2026-11-16)
	transform: "water_of_life.svg", // the Water of Life (2026-11-20, our own drawing; was Gwent's Mardroeme icon)
	destiny: "tablet_of_destinies.svg", // the Tablet of Destinies (2026-11-20, our own drawing)
	wish: "card_special_wish.png", // the Genie's wish (2026-11-29, our own: an oil lamp)
	lure: "card_special_seize.png", // Lured Away (Majnoon): the reference's Seize hand, which does the same thing
	decoy: false,
};

// AN ABILITY'S ICON, for the places that DESCRIBE an ability (2026-11-29): the codex and the card view (right-click).
// It's the same icon the cards show. Not for leaders: they show no ability icon anywhere.
// The Decoy shows no icon on its card on purpose, so in those lists it uses the reference's decoy icon.
const LIST_ONLY_ICONS = { decoy: "card_special_decoy.png" };

// The icon's file name (in assets/icons/), or null when the ability has none.
export function abilityIconFile(ability) {
	return LIST_ONLY_ICONS[ability] || SPECIAL_ICONS[ability] || ABILITY_ICONS[ability] || null;
}

// The icon as a picture, ready to put next to the ability's name, or null when there's none.
// className: its CSS class, which sets its size where it's used (codex.css, picker.css).
export function abilityIcon(ability, className = "ability-icon") {
	const file = abilityIconFile(ability);
	if (!file) return null;
	const img = document.createElement("img");
	img.className = className;
	img.src = `assets/icons/${file}`;
	img.alt = ""; // the ability's name is written next to it, so a screen reader doesn't need the picture
	img.draggable = false;
	return img;
}

// What a card shows while its ability has no icon yet.
const ABILITY_PLACEHOLDERS = {
	summon: "👥", pack: "🐾", resurrection: "✨", graverobber: "💀", spy: "🕵️", reveal: "👁️", steal: "🖐️", crimson_flame: "🔥", horn: "📯",
	buff: "💪", bond: "🤝", wish: "🧞", sunstroke: "🥵", sandstorm: "🌪️", rain: "🌧️",
	possess: "👻", burden: "🧓", avenger: "🔁", shapeshift: "🐺", transform: "🌕", scorch: "🔥", clear: "☀️",
	lure: "🌀", destiny: "📜", eye: "⚖️", scribe: "📜", gardens: "🌴",
};

// Remembers which card each element shows, so the card view knows what was right-clicked.
const cardOf = new WeakMap();

export function getCardData(el) {
	return cardOf.get(el);
}

// Picks one random image from card.images outside a match (Deck Builder, Codex), cached per card id so clicks don't flicker.
export function pickCardForm(card, cache) {
	if (!Array.isArray(card.images) || card.images.length === 0) return card;
	let image = cache.get(card.id);
	if (!image) {
		image = card.images[Math.floor(Math.random() * card.images.length)];
		cache.set(card.id, image);
	}
	return { ...card, image: image };
}

// power: the number the card shows. On a row, the board passes the power the card counts with right now:
// green when that's more than its own power (a horn, a buff), red when it's less (weather).
export function createCardElement(card, power = card.power) {
	const el = document.createElement("div");
	el.className = "card";
	el.dataset.uid = card.uid; // which card this is, so a click can tell the game "card 17"
	el.dataset.faction = card.faction; // picks the ribbon color in card.css
	if (card.legendary) el.classList.add("legendary");
	if (card.image) el.style.backgroundImage = `url("assets/sm/${card.image}")`;

	// The faction ribbon: power (a crown for leaders), then the row icon, then the ability icon.
	// Special cards (weather, the horn, Scorch...) have no power or row, and no ribbon cloth (2026-11-16): only their
	// ability's icon, in the top-left corner. The ribbon's picture is the faction's (css/factions.css).
	const ribbon = part("div", "card-ribbon");
	if (card.type === "leader") {
		el.classList.add("leader");
		ribbon.append(part("span", "power-badge", "👑")); // leaders have no power or row
	} else if (card.type === "unit") {
		const badge = part("span", "power-badge", power);
		if (power > card.power) badge.classList.add("up");
		if (power < card.power) badge.classList.add("down");
		ribbon.append(badge);
		const rowIcon = card.ability === "agile" ? AGILE_ROW_ICON : ROW_ICONS[card.row];
		ribbon.append(iconBadge("row-badge", rowIcon, "?"));
	} else if (card.type === "special") {
		el.classList.add("special"); // no ribbon cloth behind its icon, like Gwent's special cards (css/card.css)
	}
	// Leaders show no ability icon, like Gwent's (2026-11-29): their ability is explained in words instead (the card
	// view, the codex, the leader's ability window).
	if (card.ability && card.type !== "leader") {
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
