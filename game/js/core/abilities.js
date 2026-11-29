// Every ability, by id: the name players see, what it does, and the code that makes it happen.
// The code only changes the match state (where cards are, who sees what); the board redraws itself after.
// DRAFT names and descriptions from your idea list in docs/rules.md: rename them to fit the theme.
//
// How the engine (core/game.js) uses these:
//   onPlay(match, card, seat, row, target)
//                                  when a card is played, or a leader uses its ability.
//                                  The engine has already taken the card out of the hand, and put a unit on its row
//                                  (a spy on the opponent's row). A special card is placed by its onPlay.
//                                  match = the whole match (core/game.js), seat = "p1" or "p2" (who played it),
//                                  row = the row the player chose (only for chooseRow: the horn)
//                                  target = the card on the board the player chose (only for targetsOwnUnit: the decoy)
//   onChoose(match, chosen, seat)  for abilities where the player picks a card first (Resurrection). onPlay sets
//                                  match.choice = { seat, ability, from, cards }:
//                                    seat     who must choose
//                                    ability  whose onChoose is called with the chosen card
//                                    from     the pile the cards are in: "discard" (it could be "deck", "hand")
//                                    cards    the uids that can be chosen
//                                  The turn waits. The player sends { type: "choose", seat, uid }, and the engine
//                                  empties match.choice and calls onChoose (core/game.js).
//   onTurnStart(match, card, side, turn)
//                                  for a card lying on the board: called at the start of every turn.
//                                  side = the side it lies on, turn = whose turn starts (the Old Man's squeeze)
//   onDestroyed(match, card, side) when the card is destroyed: burned by Scorch or sacrificed for a wish, NOT
//                                  the end of the round (the Royal Scribe draws a card). See destroy, below.
// Settings the engine and the board read:
//   goesToOpponent: true           the unit goes on the opponent's row (the spy)
//   chooseRow: true                the player picks one of their rows for it, beside the row (the horn)
//   rows: ["close", "ranged"]      the player picks which of these rows the unit goes on (Agile)
//   targetsOwnRow: true            the player picks one of their rows for it to act on (Transformation)
//   targetsOwnUnit: true           the player picks a unit on one of their rows (the decoy)
//   targetsEnemyUnit: true         the player picks a unit on the opponent's side (Possessed, the Old Man).
//                                  enemyRows: only on these rows. With no card picked, it takes the strongest.
//                                  canTarget(card, target): false for a unit it may not pick (the Old Man: one he
//                                  already rode)
//   playsAnywhere: true            a special card with nothing to pick: any of your rows plays it (Scorch)
//   luresWeakest: true             the player clicks one of the opponent's weakest units (Lured Away, Majnoon)
//   targetsSleeper: true           the player picks a card on their rows that needs activation (Tablet of Destinies)
//   activate(match, unit, row)     on a unit's ability: what happens when it's activated (the Shapeshifter)
//   clearsWeather: true            played on the weather box (Clear Weather)
//   needsWish: true                the player picks a wish and the units that pay for it (the Genie)
//   weatherRow: "close"            the row a weather card hits
//
// Fields a card can carry during a match (they're not in cards.js; they go away when it leaves the board):
//   boost      a number added to its power at the very end (Possessed steals with it, the Old Man squeezes)
//   ridesOn    the Old Man: the uid of the card he rides on; squeezed: how much he took from it so far
//   rode       the Old Man: every uid he has ridden (kept in the hand after a Decoy, forgotten in the discard pile)
// Two optional fields in cards.js (only on the cards that need them):
//   summons         Avenger: the id of the card that takes its place
//   transformsInto  Shapeshifter: the id of its true form
import { randomInt } from "./random.js";
import { CARDS, ROWS } from "./cards.js";

export const ABILITIES = {
	// SUMMON (Gwent's Muster): the card calls every unit of its group (the `group` field in cards.js) out of your
	// hand and your deck, each onto its own row. One card played, the whole group on the board.
	// The cards it brings don't use their own ability: they were called, not played.
	summon: {
		name: "Summon",
		description: "Also plays every card with the same group from your hand and your deck.",
		onPlay(match, card, seat) {
			summonGroup(match, card, seat);
		},
	},

	// PACK (the Ghouls): calls every card with the same group from your hand and deck, and doubles every member's
	// power only while the ENTIRE group from cards.js is on your board together (miss even one, and none get buffed).
	pack: {
		name: "Pack",
		description: "Calls every card with the same group from your hand and your deck. If the whole group is on your board together, each counts double.",
		onPlay(match, card, seat) {
			summonGroup(match, card, seat);
		},
	},

	// RESURRECTION (Gwent's Medic): you choose a unit in your discard pile, and it is played at once, as if from
	// your hand. So its own ability happens too: a spy goes to your opponent's side and draws you 2 cards, a
	// Summon card brings its group, and a Resurrection card lets you choose again.
	// Only units can come back (no special cards). A spy your opponent played on your side lies in YOUR discard
	// pile after the round, so you can bring it back and send it to their side.
	// With no unit in your discard pile, nothing happens: the card is just a unit on its row.
	// It's a move in two steps: onPlay asks for the choice (match.choice), and the turn waits. The player then
	// sends { type: "choose", seat, uid }, and the engine calls onChoose with the chosen card.
	resurrection: {
		name: "Resurrection",
		description: "Choose a unit card from your discard pile: it is played at once, and its ability happens too.",
		onPlay(match, card, seat) {
			const units = match[seat].discard.filter(isTargetableUnit);
			if (units.length > 0) {
				match.choice = { seat: seat, ability: "resurrection", from: "discard", cards: units.map((c) => c.uid) };
			}
		},
		onChoose(match, chosen, seat) {
			const discard = match[seat].discard;
			discard.splice(discard.indexOf(chosen), 1);
			comeIntoPlay(match, chosen, seat);
		},
	},

	// GRAVEROBBER (Al-Sa'luwa): like Resurrection, but steals a unit from your OPPONENT'S discard pile and plays
	// it onto your side at once (its ability happens for you too). Legendary units can't be stolen.
	graverobber: {
		name: "Graverobber",
		description: "Choose a unit card from your opponent's discard pile: it is played on your side at once, and its ability happens too.",
		onPlay(match, card, seat) {
			const units = match[other(seat)].discard.filter(isTargetableUnit);
			if (units.length > 0) {
				match.choice = {
					seat: seat,
					owner: other(seat),
					ability: "graverobber",
					from: "discard",
					cards: units.map((c) => c.uid),
				};
			}
		},
		onChoose(match, chosen, seat) {
			const discard = match[other(seat)].discard;
			discard.splice(discard.indexOf(chosen), 1);
			chosen.owner = seat;
			comeIntoPlay(match, chosen, seat);
		},
	},

	spy: {
		name: "Spy",
		description: "Goes to your opponent's side of the board and draws you 2 cards.",
		goesToOpponent: true, // the engine puts it on their row: its power counts for them
		onPlay(match, card, seat) {
			const player = match[seat];
			player.hand.push(...player.deck.splice(0, 2)); // the top 2 cards of your deck
		},
	},

	// REVEAL: you see ONE card of your opponent's hand, picked at random. Not the whole hand: that was too strong
	// (your call, 2026-11-15). The card stays face up for you, in their hand on the board, for as long as they hold
	// it. It works like the Genie's wish for sight (seeCards, below).
	// It's for a LEADER (or a legendary card, once they exist), not a normal unit: the card check
	// (create-card.js) says so if a unit gets it.
	reveal: {
		name: "Reveal",
		description: "You see one card of your opponent's hand, picked at random. It stays face up for you while they hold it.",
		onPlay(match, card, seat) {
			seeCards(match, seat, 1);
		},
	},

	steal: {
		name: "Steal",
		description: "Takes the top card of your opponent's deck into your hand.",
		onPlay(match, card, seat) {
			match[seat].hand.push(...match[other(seat)].deck.splice(0, 1));
		},
	},

	// THE HORN: a special card. You choose one of your rows; it goes in the slot beside that row, and every unit
	// in that row counts double (see powerOf below). One horn per row.
	horn: {
		name: "Horn",
		description: "Choose one of your rows: every unit in it counts double. One horn per row.",
		chooseRow: true,
		onPlay(match, card, seat, row) {
			match[seat].horns[row] = card;
		},
	},

	// THE BUFF: a unit that lifts the other units in its row: each of them counts +1, in any weather (see powerOf
	// below). Two buff units: +2, and so on. Nothing happens at the moment it's played, so its onPlay is empty.
	buff: {
		name: "Buff",
		description: "Every other unit in this row counts +1, even in bad weather.",
		onPlay() {},
	},

	// THE BOND (Gwent's Tight Bond, the handshake): bond cards of the same group (the `group` field in cards.js)
	// make each other stronger while they share a row. Two of them: each counts double. Three: each counts triple.
	// So three 4s are worth 4 x 3 + 4 x 3 + 4 x 3 = 36. Nothing happens at the moment one is played: the counting
	// is in powerOf below.
	bond: {
		name: "Bond",
		description: "With other Bond cards of the same group in its row, each counts its power times how many they are: two count double, three count triple.",
		onPlay() {},
	},

	// THE WISH (the Genie): a special card with no power. You choose one of the wishes (WISHES, below) and pay for
	// it by sacrificing units from your own rows: the power they show on the board must add up to the wish's cost
	// or more. The sacrificed units and the Genie go to your discard pile, then the wish comes true.
	// The move carries both choices: { type: "play", seat, uid, wish: "scorch", sacrifice: [12, 30] }.
	wish: {
		name: "Wish",
		description: "Choose a wish, then sacrifice units from your rows whose power adds up to its cost. The wish comes true.",
		needsWish: true, // the move says which wish, and which units pay for it
		onPlay(match, card, seat, row, target, wish) {
			const player = match[seat];
			for (const unit of wish.sacrifice) {
				const cards = player.rows[unit.row];
				cards.splice(cards.indexOf(unit), 1);
				destroy(match, unit, seat);
			}
			player.discard.push(card); // the Genie is used up
			WISHES[wish.id].grant(match, seat);
		},
	},

	// THE DECOY: a special card. You choose a unit on one of your rows: the decoy takes its place, and the unit goes
	// back to your hand, so you can play it again and use its ability again (a spy draws 2 more cards).
	// A Summon card played again only plays the related cards still in your hand or deck. The ones it brought the
	// first time are already on the board, so usually nothing more comes.
	// The decoy itself counts 0 and gets nothing from buffs or the horn (powerOf). It goes to the discard pile
	// with the rest of the row when the round ends.
	decoy: {
		name: "Decoy",
		description: "Choose a unit on one of your rows: it goes back to your hand, and the decoy takes its place.",
		targetsOwnUnit: true, // the move says which card: { type: "play", seat, uid, target: the unit's uid }
		onPlay(match, card, seat, row, target) {
			const player = match[seat];
			const cards = player.rows[target.row];
			cards.splice(cards.indexOf(target), 1, card); // the decoy takes the unit's exact spot in the row
			leaveBoard(match, target); // back in the hand: what happened to it on the board is over
			player.hand.push(target);
		},
	},

	// ---------- The second batch (2026-11-16) ----------

	// POSSESSED (Monsters only, the card check says so): a unit with its own power. You pick a unit on your
	// opponent's side: it loses HALF the power it counts with right now (rounded down, boosts included), and this card
	// gains that half. Example: their 6, doubled by a horn to 12, drops to 6, and this card gets +6.
	// The amount is fixed when it's played: if their horn goes away later, the +6 and the -6 stay.
	// With no card picked (brought back by Resurrection), it takes from their strongest unit.
	possess: {
		name: "Possessed",
		description: "Pick a unit on your opponent's side: it loses half its power (rounded down), and this card gains that half.",
		targetsEnemyUnit: true,
		onPlay(match, card, seat, row, target) {
			const side = other(seat);
			const victim = target || strongestUnit(match, side, ROWS);
			if (!victim) return; // nothing on their side: it's just a unit
			const half = Math.floor(powerOf(match, victim, side) / 2);
			victim.boost = (victim.boost || 0) - half;
			card.boost = (card.boost || 0) + half;
		},
	},

	// THE OLD MAN OF THE SEA (Sindbad's fifth voyage), "the Burden": a unit with its own power. You pick a unit on
	// your opponent's CLOSE-COMBAT row, and he climbs on its back. At the start of each of your opponent's turns, that
	// unit loses 1 power (never below 0). While he rides it, its owner can't take it back with a Decoy.
	// HIS SQUEEZE ONLY LASTS WHILE HE'S ON THE BOARD (your call, 2026-11-16): when he leaves it (taken back with a
	// Decoy, burned by Scorch, sacrificed), the card he rode gets back every point he squeezed out of it (letGo, below).
	// Played again, he must climb on a card he hasn't ridden yet; he forgets them when he goes to the discard pile.
	// The squeezing also stops when your opponent passes (they get no more turns).
	// With no card picked (brought back by Resurrection), he climbs on their strongest close-combat unit.
	// Fields on his card: ridesOn (the uid he rides now), squeezed (how much he took from it), rode (every uid he rode).
	burden: {
		name: "The Burden",
		description: "Pick a unit on your opponent's close-combat row: he climbs on its back. It loses 1 power at the start of each of their turns, and can't be taken back with a Decoy. If he leaves the board, it gets its power back.",
		targetsEnemyUnit: true,
		enemyRows: ["close"],
		// Not a card he already rode.
		canTarget(card, target) {
			return !(card.rode || []).includes(target.uid);
		},
		onPlay(match, card, seat, row, target) {
			const rode = card.rode || [];
			const victim = target || strongestUnit(match, other(seat), ["close"], rode);
			card.ridesOn = victim ? victim.uid : null;
			card.squeezed = 0;
			if (victim) card.rode = [...rode, victim.uid];
		},
		onTurnStart(match, card, side, turn) {
			if (turn === side || !card.ridesOn) return; // only at the start of the other player's turns
			const victim = findUnit(match, turn, card.ridesOn);
			if (victim && powerOf(match, victim, turn) > 0) {
				victim.boost = (victim.boost || 0) - 1;
				card.squeezed++;
			}
		},
	},

	// AGILE (Gwent's Agile): a unit you can put on your close-combat row OR your ranged row. The move says which
	// ({ type: "play", seat, uid, row: "ranged" }). Its `row` in cards.js is where it goes when nobody chooses
	// (Summon, Resurrection).
	agile: {
		name: "Agile",
		description: "You choose: it goes on your close-combat row or your ranged row.",
		rows: ["close", "ranged"],
		onPlay() {},
	},

	// AVENGER (Gwent's Avenger): when this card leaves the board (at the end of the round, burned by Scorch,
	// sacrificed for a wish), the card named in its `summons` field appears on that card's own row, on the same side.
	// That card is new: it comes from nowhere, not from the deck. (See toDiscard, below.)
	avenger: {
		name: "Avenger",
		description: "When this card leaves the board, another card takes its place.",
		onPlay() {},
	},

	// SHAPESHIFTER (Gwent's Berserker): a unit that turns into its true form (its `transformsInto` field) when a
	// Transformation card is played on its row. Nothing happens when it's played.
	// A CARD THAT NEEDS ACTIVATION has an `activate` function: what happens when it's woken up by the Water of Life
	// (its whole row) or the Tablet of Destinies (just this card). Today only the Shapeshifter has one. A new kind of
	// card that waits to be activated: give its ability an activate(match, unit, row), and both cards work on it.
	shapeshift: {
		name: "Shapeshifter",
		description: "Waits to be activated (Water of Life, Tablet of Destinies): then it turns into its true form.",
		onPlay() {},
		activate(match, unit, row) {
			if (CARDS[unit.transformsInto]) becomeCard(unit, unit.transformsInto, row);
		},
	},

	// TRANSFORMATION, "the Water of Life" (Gwent's Mardroeme): a special card. You pick one of your rows: EVERY card in
	// it that needs activation is activated (a Shapeshifter turns into its true form, and stays that form). Then the
	// card goes to your discard pile. (In Gwent it stays beside the row; ours is used once.)
	transform: {
		name: "Water of Life",
		description: "Pick one of your rows: every card in it that needs activation is activated.",
		targetsOwnRow: true,
		onPlay(match, card, seat, row) {
			for (const unit of [...match[seat].rows[row]]) activateUnit(match, unit, row);
			match[seat].discard.push(card);
		},
	},

	// THE TABLET OF DESTINIES (2026-11-20): a special card. You pick ONE card on your rows that needs activation: it is
	// activated. Then the tablet goes to your discard pile. It can't be played while you have no such card on the board.
	destiny: {
		name: "Tablet of Destinies",
		description: "Pick one card on your rows that needs activation: it is activated.",
		targetsSleeper: true, // the move says which card: { ..., target: its uid }
		onPlay(match, card, seat, row, target) {
			if (target) activateUnit(match, target, target.row);
			match[seat].discard.push(card);
		},
	},

	// LURED AWAY (Majnoon, 2026-11-20, your idea): a special card. Your opponent's WEAKEST unit goes mad and walks
	// over to your side, onto the same row: its power now counts for you, and stops counting for them.
	// "Weakest" is the power it counts with right now (weather, horns, boosts included). If several are equally weak,
	// you pick which one (the move's target); with no pick (the AI's way, or brought back somehow), the match's own
	// random numbers pick, so both computers agree online. Only units: a Decoy on their row isn't lured.
	// It can't be played while your opponent has no unit on the board. Then the card goes to your discard pile.
	// The lured unit keeps what happened to it (a Possessed's loss, an Old Man's squeeze). At the end of the round it
	// goes to YOUR discard pile, like a spy does on the side it lies on.
	lure: {
		name: "Lured Away",
		description: "The weakest unit on your opponent's side comes over to your side, on the same row. If several are equally weak, you pick one.",
		luresWeakest: true, // the move may say which of the equally weak units: { ..., target: its uid }
		onPlay(match, card, seat, row, target) {
			const side = other(seat);
			const weakest = weakestUnits(match, side);
			const victim = target && weakest.includes(target) ? target : weakest[randomInt(match, weakest.length)];
			if (victim) {
				const from = match[side].rows[victim.row];
				from.splice(from.indexOf(victim), 1);
				match[seat].rows[victim.row].push(victim);
			}
			match[seat].discard.push(card);
		},
	},

	// SCORCH (Gwent's Scorch): a special card. The strongest unit on the board is destroyed; if several are equally
	// strong, all of them, on both sides (scorch, below). Then the card goes to your discard pile.
	scorch: {
		name: "Scorch",
		description: "The strongest unit on the board is destroyed. If several are equally strong, all of them, on both sides.",
		playsAnywhere: true,
		onPlay(match, card, seat) {
			scorch(match);
			match[seat].discard.push(card);
		},
	},

	// CLEAR WEATHER (Gwent's Clear Weather): a special card. Every weather card leaves the board (to the discard pile
	// of whoever played it), then this card goes to your discard pile.
	clear: {
		name: "Clear Weather",
		description: "All the weather leaves the board, on both sides.",
		clearsWeather: true,
		onPlay(match, card, seat) {
			for (const w of match.weather) match[w.owner].discard.push(w);
			match.weather = [];
			match[seat].discard.push(card);
		},
	},

	// ---------- Old Mesopotamia (2026-11-24): not on any card yet, you'll give them to cards later ----------
	// The card check (create-card.js) says so if one goes on a card that isn't a Mesopotamia unit.

	// AN EYE FOR AN EYE (Hammurabi's law): a unit. When it's played, the strongest enemy unit in the SAME row on your
	// opponent's side, if it's stronger than this card, is lowered to this card's power.
	// Example: you play a 5 on your close-combat row, and their close-combat row has a 9: the 9 drops to 5 (-4).
	// "Power" is what both count with right now (weather, horns, buffs included). Like Possessed, the loss is fixed
	// when it's played (a boost of -4): if their horn goes away later, the -4 stays.
	// It picks by itself (no click needed): the strongest one. If several are equally strong, the first in the row.
	eye: {
		name: "An Eye for an Eye",
		description: "The strongest enemy unit in this card's row, if it's stronger than this card, is lowered to this card's power.",
		onPlay(match, card, seat) {
			const side = other(seat);
			const victim = strongestUnit(match, side, [card.row]);
			if (!victim) return; // nothing in that row on their side: it's just a unit
			const mine = powerOf(match, card, seat);
			const theirs = powerOf(match, victim, side);
			if (theirs > mine) victim.boost = (victim.boost || 0) - (theirs - mine);
		},
	},

	// ROYAL SCRIBE: a unit. When it's DESTROYED (burned by Scorch, sacrificed for a wish), the player who owns it draws
	// the top card of their deck. Leaving the board at the end of a round is not being destroyed: no card then.
	// (The engine calls onDestroyed: see destroy, below.)
	scribe: {
		name: "Royal Scribe",
		description: "When this card is destroyed (Scorch, a sacrifice), its owner draws a card.",
		onPlay() {},
		onDestroyed(match, card) {
			const owner = match[card.owner];
			if (owner) owner.hand.push(...owner.deck.splice(0, 1)); // nothing happens if their deck is empty
		},
	},

	// HANGING GARDENS: a unit. While it's on a row, weather doesn't hurt THAT row on ITS side: every card there (the
	// Gardens too) counts its full power again. The opponent's row with the same name still suffers the weather.
	// When the Gardens leave the board, the weather hits that row again. Nothing happens at the moment it's played:
	// the healing is in powerOf (below).
	gardens: {
		name: "Hanging Gardens",
		description: "Weather doesn't hurt this row on your side: every card in it keeps its full power.",
		onPlay() {},
	},

	// WEATHER: every weather ability works the same way; only the name and the row are different.
	// To add one, copy a block and change name, description and weatherRow. (The picture on the row: css/weather.css.)
	// One weather per row: while it's there, the engine won't let another one on that row be played.
	sunstroke: {
		name: "Sunstroke",
		description: "Every close-combat card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "close",
		onPlay: weather,
	},

	sandstorm: {
		name: "Sandstorm",
		description: "Every ranged card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "ranged",
		onPlay: weather,
	},

	rain: {
		name: "Rain",
		description: "Every siege card, on both sides, drops to power 1 until the round ends. Buff units in the row still add their +1.",
		weatherRow: "siege",
		onPlay: weather,
	},

	// CRIMSON FLAME (The Red King, leader): choose one of two modes on an enemy row:
	//   spread  deal 6 spread fire damage (1 at a time to random targetable units on that row)
	//   embers  ignite that enemy row for 3 turns (1 fire damage to each targetable unit at the start of their turns)
	// Whenever a unit is destroyed by fire (power drops to 0), your strongest unit on the board gains +1 boost.
	crimson_flame: {
		name: "Crimson Flame",
		description: "Choose one: deal 6 spread fire damage across an enemy row, or ignite it with Scorching Embers for 3 turns (1 damage per turn). Your strongest unit gains +1 boost for each unit destroyed by fire.",
		leaderOnly: true,
		modes: {
			spread: {
				name: "Crimson Barrage",
				description: "Deal 6 spread fire damage across one enemy row. Your strongest unit gains +1 boost for every unit destroyed.",
			},
			embers: {
				name: "Scorching Embers",
				description: "Ignite one enemy row for 3 turns: each unit there takes 1 damage at the start of their turn. Your strongest unit gains +1 boost for every unit destroyed.",
			},
		},
		onPlay(match, card, seat, row, target, wish, mode) {
			const enemy = other(seat);
			if (mode === "spread") {
				for (let i = 0; i < 6; i++) {
					const alive = match[enemy].rows[row].filter(isTargetableUnit);
					if (alive.length === 0) break;
					const victim = alive[randomInt(match, alive.length)];
					dealFireDamage(match, victim, enemy, 1, seat);
				}
			} else if (mode === "embers") {
				match[enemy].embers[row] = { turns: 3, by: seat };
			}
		},
	},
};

// THE GENIE'S WISHES. Each one has a name, what it does, its cost (the power you must sacrifice), its picture and the
// code that makes it come true. SAMPLE costs: change the numbers freely. To add a wish, copy a block.
// image: the picture's file name in assets/wishes/, shown at the top of the wish's button in the wish window
// (js/ui/wish.js). Empty (""): a placeholder frame shows instead. About 3:2, like 600 x 400.
// The first two do what the Reveal and Steal abilities do; the third is Gwent's Scorch.
export const WISHES = {
	sight: {
		name: "Wish for sight",
		description: "You see one card of your opponent's hand, picked at random. It stays face up for you while they hold it.",
		cost: 2,
		image: "",
		grant(match, seat) {
			seeCards(match, seat, 1);
		},
	},
	steal: {
		name: "Wish for plunder",
		description: "You take the top card of your opponent's deck into your hand.",
		cost: 4,
		image: "",
		grant(match, seat) {
			match[seat].hand.push(...match[other(seat)].deck.splice(0, 1));
		},
	},
	scorch: {
		name: "Wish for fire",
		description: "The strongest unit on the board is destroyed. If several are equally strong, all of them, on both sides.",
		cost: 6,
		image: "",
		grant(match) {
			scorch(match);
		},
	},
};

// SEEING SINGLE CARDS: `seat` gets to see `count` cards of the opponent's hand, picked at random among the ones
// it can't see yet. Their uids go in player.seenCards, and the board shows those cards face up in the
// opponent's hand for as long as they're held. Nothing in the game shows the WHOLE hand any more (2026-11-15).
// Reveal and the Genie's wish for sight show 1; a leader ability can call this with 2.
// The picking uses the match's own random numbers (random.js), so it's the same card on both computers online.
// Gives back the cards that were shown.
export function seeCards(match, seat, count) {
	const player = match[seat];
	const hidden = match[other(seat)].hand.filter((c) => !player.seenCards.includes(c.uid));
	const shown = [];
	while (shown.length < count && hidden.length > 0) {
		const card = hidden.splice(randomInt(match, hidden.length), 1)[0];
		player.seenCards.push(card.uid);
		shown.push(card);
	}
	return shown;
}

// SCORCH: the strongest unit on the board goes to its side's discard pile. Several equally strong: all of them.
// "Strongest" is the power a card counts with right now (weather, bonds, buffs and horns included), and it can
// be your own card: the fire doesn't take sides. Gives back the cards it destroyed.
export function scorch(match) {
	const units = []; // every targetable unit on the board: { card, seat, power }
	for (const seat of ["p1", "p2"]) {
		for (const row of Object.values(match[seat].rows)) {
			for (const card of row) {
				if (isTargetableUnit(card)) units.push({ card: card, seat: seat, power: powerOf(match, card, seat) });
			}
		}
	}
	if (units.length === 0) return [];
	const highest = Math.max(...units.map((u) => u.power));
	const burned = units.filter((u) => u.power === highest);
	// All of them leave first, then each goes to the discard pile: an Avenger's new card must not be burned too.
	for (const { card, seat } of burned) {
		const cards = match[seat].rows[card.row];
		cards.splice(cards.indexOf(card), 1);
	}
	for (const { card, seat } of burned) destroy(match, card, seat);
	return burned.map((u) => u.card);
}

// A CARD IS DESTROYED (burned by Scorch, sacrificed for a wish): it goes to the discard pile like any card leaving
// the board (toDiscard, below), then its ability's onDestroyed happens, if it has one (the Royal Scribe draws).
// The end of a round is NOT destroying: core/game.js calls toDiscard directly then.
// The caller has already taken it off its row.
export function destroy(match, card, side) {
	toDiscard(match, card, side);
	const ability = ABILITIES[card.ability];
	if (ability && ability.onDestroyed) ability.onDestroyed(match, card, side);
}

// A CARD LEAVES THE BOARD for the discard pile on `side` (the side it lay on). Every way a unit leaves the board
// comes through here: the end of the round (core/game.js), Scorch, a wish's sacrifice. The caller has already taken
// it off its row. Here:
//   - what happened to it on the board is forgotten (leaveBoard), so Resurrection brings back a fresh card. The Old
//     Man also forgets which cards he rode
//   - an Avenger calls its card: a new card, on that card's own row, same side
export function toDiscard(match, card, side) {
	leaveBoard(match, card);
	delete card.rode;
	match[side].discard.push(card);
	if (card.ability === "avenger" && CARDS[card.summons]) {
		const comer = makeCard(match, card.summons, card.owner);
		match[side].rows[comer.row].push(comer);
	}
}

// A card leaves the board (back to the hand, or to the discard pile): what it got there is taken away. If it's the
// Old Man, he lets go first, and the card he rode gets its power back.
function leaveBoard(match, card) {
	letGo(match, card);
	delete card.boost;
	delete card.ridesOn;
	delete card.squeezed;
	const ability = ABILITIES[card.ability];
	if (ability && ability.rows && CARDS[card.id]) card.row = CARDS[card.id].row;
}

// A unit STAYS on the board for the next round (the Monsters' perk, core/perks.js): like leaving the board, what it
// got this round is taken away (boosts, losses, the Old Man's ride), but it stays on the row it's on.
export function stayOnBoard(match, card) {
	letGo(match, card);
	delete card.boost;
	delete card.ridesOn;
	delete card.squeezed;
}

// The Old Man lets go: the card he rides gets back every point he squeezed out of it, if it's still on the board.
// (Not what Possessed took from it: that's a separate amount, and stays.)
function letGo(match, card) {
	if (!card.ridesOn || !card.squeezed) return;
	for (const side of ["p1", "p2"]) {
		const victim = findUnit(match, side, card.ridesOn);
		if (!victim) continue;
		victim.boost = (victim.boost || 0) + card.squeezed;
		if (victim.boost === 0) delete victim.boost;
	}
}

// The pile a pending match.choice picks from (usually the chooser's own, or the opponent's for Graverobber).
export function choicePile(match, choice) {
	return match[choice.owner || choice.seat][choice.from];
}

// A normal unit that abilities, weather, Scorch, Decoy, and sacrifices can affect (not a decoy or a legendary hero).
export function isTargetableUnit(card) {
	return Boolean(card) && card.type === "unit" && !card.legendary;
}

// A new card for the match, from its id in cards.js, numbered like every other card (match.nextUid).
// The same as createCard in create-card.js: that file can't be imported here, because it imports this one.
function makeCard(match, id, owner) {
	const data = CARDS[id];
	const card = { ...data, id: id, uid: match.nextUid++, owner: owner };
	if (Array.isArray(data.images) && data.images.length > 0) {
		card.image = data.images[randomInt(match, data.images.length)];
	}
	return card;
}

// A card turns into another card from cards.js (Transformation). It keeps who it is in the match (its uid, its
// owner) and the row it's on, so it stays where it is; everything else becomes the new card's.
function becomeCard(card, id, row) {
	delete card.transformsInto;
	delete card.summons;
	Object.assign(card, CARDS[id], { id: id, row: row });
}

// The strongest unit on `side`'s rows (only these rows), by the power it counts with now, leaving out the uids in
// `skip`. null when there's none. Legendary units are immune to enemy targeting abilities.
function strongestUnit(match, side, rows, skip = []) {
	let best = null;
	for (const row of rows) {
		for (const card of match[side].rows[row]) {
			if (!isTargetableUnit(card) || skip.includes(card.uid)) continue;
			if (!best || powerOf(match, card, side) > powerOf(match, best, side)) best = card;
		}
	}
	return best;
}

// Does this card wait to be activated? (Its ability has an activate function: the Shapeshifter.)
export function needsActivation(card) {
	const ability = ABILITIES[card.ability];
	return card.type === "unit" && Boolean(ability && ability.activate);
}

// The cards on `seat`'s rows that wait to be activated (what the Tablet of Destinies can pick).
export function sleepers(match, seat) {
	return ROWS.flatMap((row) => match[seat].rows[row].filter(needsActivation));
}

// Wakes one card up, if it waits to be activated.
function activateUnit(match, unit, row) {
	if (needsActivation(unit)) ABILITIES[unit.ability].activate(match, unit, row);
}

// The weakest units on `side`'s rows, by the power they count with now: all the ones that share the lowest power
// (several when they tie), in row order. [] when there's no unit. (Lured Away, the screen and the AI use it.)
export function weakestUnits(match, side) {
	const units = ROWS.flatMap((row) => match[side].rows[row].filter(isTargetableUnit));
	if (units.length === 0) return [];
	const lowest = Math.min(...units.map((c) => powerOf(match, c, side)));
	return units.filter((c) => powerOf(match, c, side) === lowest);
}

// The unit with this uid on `side`'s rows, or undefined.
function findUnit(match, side, uid) {
	for (const row of ROWS) {
		const card = match[side].rows[row].find((c) => c.uid === uid && c.type === "unit");
		if (card) return card;
	}
}

// The Old Man riding this card, or null.
export function riderOf(match, card) {
	for (const side of ["p1", "p2"]) {
		for (const row of ROWS) {
			const rider = match[side].rows[row].find((c) => c.ridesOn === card.uid);
			if (rider) return rider;
		}
	}
	return null;
}

// Is the Old Man riding this card? (Then its owner can't take it back with a Decoy.)
export function isRidden(match, card) {
	return Boolean(riderOf(match, card));
}

// THE START OF A TURN (core/game.js calls this when `turn` gets the turn): every card on the board whose ability
// does something then (onTurnStart) does it, and any Scorching Embers on `turn`'s rows burn for 1 damage.
export function startOfTurn(match, turn) {
	for (const side of ["p1", "p2"]) {
		for (const row of ROWS) {
			for (const card of [...match[side].rows[row]]) {
				const ability = ABILITIES[card.ability];
				if (ability && ability.onTurnStart) ability.onTurnStart(match, card, side, turn);
			}
		}
	}
	for (const row of ROWS) {
		const ember = match[turn].embers && match[turn].embers[row];
		if (!ember) continue;
		for (const unit of [...match[turn].rows[row]]) {
			dealFireDamage(match, unit, turn, 1, ember.by);
		}
		ember.turns--;
		if (ember.turns <= 0) match[turn].embers[row] = null;
	}
}

// Fire damage from Crimson Flame: lowers boost by `amount`. If the unit's power drops to 0, it is destroyed and
// `attackerSeat`'s strongest targetable unit gains +1 boost.
function dealFireDamage(match, unit, side, amount, attackerSeat) {
	if (!isTargetableUnit(unit)) return false;
	unit.boost = (unit.boost || 0) - amount;
	if (powerOf(match, unit, side) <= 0) {
		const cards = match[side].rows[unit.row];
		const idx = cards.indexOf(unit);
		if (idx !== -1) cards.splice(idx, 1);
		destroy(match, unit, side);
		const champ = strongestUnit(match, attackerSeat, ROWS);
		if (champ) champ.boost = (champ.boost || 0) + 1;
		return true;
	}
	return false;
}

// A CARD COMES INTO PLAY for `seat`: a unit goes on its row (a spy: on the opponent's row), then its ability
// happens. A special card is placed by its ability's onPlay (the horn beside a row, weather in the weather box).
// Used when a card is played from the hand (core/game.js), and when one comes back from the discard pile
// (Resurrection, above). row, target and wish: only for cards that need them (the horn's row, the decoy's unit,
// the Genie's wish as { id, sacrifice: the units that pay for it }).
export function comeIntoPlay(match, card, seat, row, target, wish, mode) {
	const ability = ABILITIES[card.ability];
	// Agile: it goes on the row the player chose, and from now on that's its row.
	if (card.type === "unit" && ability && ability.rows && ability.rows.includes(row)) card.row = row;
	if (card.type === "unit") {
		const side = ability && ability.goesToOpponent ? other(seat) : seat;
		match[side].rows[card.row].push(card);
	}
	if (ability) ability.onPlay(match, card, seat, row, target, wish, mode);
}

// Shared by every weather ability: the card goes in the weather box. Its effect is in powerOf (below),
// and the engine empties the weather box when the round ends.
function weather(match, card) {
	match.weather.push(card);
}

// The weather card hitting this row right now, if there is one. It hits that row on both sides of the board.
export function weatherOn(match, row) {
	return match.weather.find((w) => ABILITIES[w.ability].weatherRow === row);
}

// The power a card on a row counts with right now. seat = whose row it's on ("p1" or "p2"). In this order:
//   1. weather on its row: it drops to 1 (not while Hanging Gardens are in that row on its side)
//   2. a bond card: times the number of bond cards of its group in the row (itself included)
//   3. buff units in its row: +1 for each one (a buff unit doesn't count itself)
//   4. a horn on its row: double all of that
//   5. its boost (Possessed, the Old Man): added at the very end. It never goes below 0
// So in a sandstorm with 2 buff units in the row, an archer counts 1 + 2 = 3, and with a horn 3 x 2 = 6.
// Steps 1 to 4 are Gwent's order. Step 5 comes last so a stolen amount stays the same whatever happens later.
export function powerOf(match, card, seat) {
	if (card.type !== "unit") return 0; // a decoy on a row counts nothing
	if (card.legendary) return card.power; // legendary units are immune to weather, buffs, horns, and boosts
	const row = match[seat].rows[card.row];
	// Hanging Gardens in this row: the weather doesn't hurt it (step 1 is skipped).
	const sheltered = row.some((c) => c.ability === "gardens");
	let power = weatherOn(match, card.row) && !sheltered ? Math.min(1, card.power) : card.power;
	if (card.ability === "bond") {
		power *= row.filter((c) => c.ability === "bond" && c.group === card.group).length;
	}
	if (card.ability === "pack" && hasFullGroup(match, seat, card.group)) {
		power *= 2;
	}
	for (const c of row) {
		if (c.ability === "buff" && c !== card) power++;
	}
	if (match[seat].horns[card.row]) power *= 2;
	return Math.max(0, power + (card.boost || 0));
}

// Calls every card with the same `group` out of `seat`'s hand and deck onto its row.
function summonGroup(match, card, seat) {
	if (!card.group) return;
	const player = match[seat];
	for (const pile of [player.hand, player.deck]) {
		const related = pile.filter((c) => c.group === card.group && c.row);
		for (const c of related) move(c, pile, player.rows[c.row]);
	}
}

// True when every card in cards.js belonging to `group` is currently on `seat`'s side of the board.
function hasFullGroup(match, seat, group) {
	if (!group) return false;
	const needed = Object.entries(CARDS).filter(([, c]) => c.group === group).map(([id]) => id);
	if (needed.length === 0) return false;
	const onBoard = new Set(ROWS.flatMap((r) => match[seat].rows[r].map((c) => c.id)));
	return needed.every((id) => onBoard.has(id));
}

// The other seat: "p2" for "p1", "p1" for "p2".
export function other(seat) {
	return seat === "p1" ? "p2" : "p1";
}

// Takes a card out of one pile and puts it at the end of another (piles are arrays: deck, hand, a row, ...).
function move(card, from, to) {
	from.splice(from.indexOf(card), 1);
	to.push(card);
}
