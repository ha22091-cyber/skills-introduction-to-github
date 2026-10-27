// THE CARD FACTORY: puts a card together from three things:
//   its data     core/cards.js (name, power, row, ability, picture file name, quote)
//   its picture  assets/sm/
//   its icons    icons.js (which icon file goes with each row and ability)
// The sizes and colors are in css/card.css.
import { ROW_ICONS, ABILITY_ICONS, ABILITY_PLACEHOLDERS } from "./icons.js";

// Remembers which card each element shows, so the card view knows what was right-clicked.
const cardOf = new WeakMap();

export function getCardData(el) {
	return cardOf.get(el);
}

export function createCardElement(card) {
	const el = document.createElement("div");
	el.className = "card";
	el.dataset.uid = card.uid; // which card this is, so a click can tell the game "card 17"
	el.dataset.faction = card.faction; // picks the ribbon color in card.css
	if (card.image) el.style.backgroundImage = `url("assets/sm/${card.image}")`;

	// The faction ribbon: power (a crown for leaders), then the row icon, then the ability icon.
	const ribbon = part("div", "card-ribbon");
	if (card.type === "leader") {
		el.classList.add("leader");
		ribbon.append(part("span", "power-badge", "👑")); // leaders have no power or row
	} else {
		ribbon.append(part("span", "power-badge", card.power));
		ribbon.append(iconBadge("row-badge", ROW_ICONS[card.row], "?"));
	}
	if (card.ability) {
		const placeholder = ABILITY_PLACEHOLDERS[card.ability] || "★";
		ribbon.append(iconBadge("ability-badge", ABILITY_ICONS[card.ability], placeholder));
	}

	// Name and quote at the bottom (small cards hide the quote).
	const text = part("div", "card-text");
	text.append(part("div", "card-name", card.name));
	if (card.quote) text.append(part("div", "card-quote", `"${card.quote}"`));

	el.append(ribbon, text);
	cardOf.set(el, card);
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
