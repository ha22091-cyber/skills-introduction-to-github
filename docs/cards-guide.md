# Cards guide

Everything you need to write a card in `game/js/core/cards.js`. Keep this open while you write cards.
(Started 2026-11-08.)

## 1. A blank card to copy

```js
	your_card_id: {
		name: "",
		faction: "mesopotamia",
		type: "unit",
		row: "close",
		power: 0,
		ability: "",
		group: "",
		image: "",
		count: 1,
		quote: "",
	},
```

Paste it inside the big `CARDS = { ... };` box, before the last `};`.

- **The id** (`your_card_id`): the card's code name. Players never see it. Lowercase, `_` instead of spaces,
  no quotes, and no two cards with the same id. Choose it once: decks use it (for example `deck.js`).
- **Text** goes in quotes: `"close"`. **Numbers** don't: `power: 5`.
- **Every line ends with a comma.** The card's closing `},` too.
- **Every field must be there**, even an empty one (`ability: "",`).

## 2. The fields

| Field | What it does | What you write |
|---|---|---|
| `name` | What players see on the card | any text: `"Assyrian Spearman"` |
| `faction` | Which faction's deck can use it, and the ribbon color | a faction id (section 5), or `"neutral"` |
| `type` | What kind of card it is | `"unit"`, `"special"` or `"leader"` (section 3) |
| `row` | Where a unit goes on the board | `"close"`, `"ranged"` or `"siege"` (section 4). `""` for specials and leaders |
| `power` | Its strength, added to the score | a number: `5`. `""` for specials and leaders |
| `ability` | Its special effect | an ability id (section 6), or `""` for none |
| `group` | Links related cards, for Summon | any word: `"ghouls"`, or `""` (section 7) |
| `image` | The picture | only the file name, the file goes in `game/assets/sm/`: `"assyrian_spearman.jpg"`, or `""` |
| `count` | How many copies the player owns (the most one deck can hold) | a whole number: `3`. `""` for leaders |
| `quote` | A short line under the name in the card view | any text, or `""`. It can't contain `"` (an apostrophe `'` is fine) |

## 3. The types: there are 3

| Type | What it is | Row? | Power? | Count? |
|---|---|---|---|---|
| `"unit"` | A fighter. It goes on one of your rows and its power counts for your score. Most of a deck. | yes | yes | yes |
| `"special"` | No row, no power: the ability is the whole card. Now: the horn, the 3 weathers and the decoy. | `""` | `""` | yes |
| `"leader"` | One per deck, in its own slot. Its ability works once per match. **Not usable yet** (milestone 2): shown only. | `""` | `""` | `""` |

Deck rules: **at least 22 units**, **at most 10 specials**, and **1 leader** (it doesn't count in either).

## 4. The rows: there are 3

Each player has 3 rows on their side of the board.

| Row | Idea | The weather that hits it |
|---|---|---|
| `"close"` | the front line: swords, spears, melee | Sunstroke |
| `"ranged"` | archers, slings, things that shoot | Sandstorm |
| `"siege"` | the back line: catapults, big machines, giant beasts | Rain |

The row picks where the card lands, its row icon, which weather hits it, and which buff units and horns lift it
(they only work on their own row).

## 5. The factions: 4, plus neutral

| Faction (what players see) | id (what you write in `faction`) |
|---|---|
| Old Mesopotamia | `"mesopotamia"` |
| Arabs | `"arabs"` |
| Monsters | `"monsters"` |
| Kurds | `"kurds"` |
| no faction | `"neutral"`: every faction's deck can use it |

Write the **id**, not the name: `faction: "mesopotamia"`, not `faction: "Old Mesopotamia"`.
A card with a faction id that doesn't exist shows up in **no** faction's collection.
The list lives in `game/js/core/factions.js`.

## 6. The abilities: 11 (10 ready, 1 not finished)

| `ability:` | Name | What it does | Goes on | Ready? |
|---|---|---|---|---|
| `"summon"` | Summon | Also plays every card with the same `group` from your hand and your deck | unit (needs a `group`) | yes |
| `"spy"` | Spy | Goes on the **opponent's** row (its power counts for them) and draws you 2 cards | unit | yes |
| `"reveal"` | Reveal | You see the opponent's hand until the round ends | unit or leader | yes |
| `"steal"` | Steal | Takes the top card of the opponent's deck into your hand | unit or leader | yes |
| `"buff"` | Buff | Every *other* unit in its row counts +1, even in bad weather | unit | yes |
| `"horn"` | Horn | You choose one of your rows: every unit in it counts double. One horn per row | special | yes |
| `"sunstroke"` | Sunstroke | Every close card, on both sides, drops to power 1 until the round ends | special | yes |
| `"sandstorm"` | Sandstorm | The same, for ranged cards | special | yes |
| `"rain"` | Rain | The same, for siege cards | special | yes |
| `"decoy"` | Decoy | You choose a unit on one of your rows: it goes back to your hand, the decoy (power 0) takes its place. No icons on the card. Full write-up: `docs/decoy.md` | special | yes |
| `"resurrection"` | Resurrection | Choose a unit from your discard pile (the graveyard): it is played at once, and its ability happens too | unit | yes |
| `"bond"` | Bond | Bond cards with the same `group` in the same row: two count double, three triple (Gwent's Tight Bond) | unit (needs a `group`) | yes |
| `"wish"` | Wish | The Genie: choose a wish, pay by sacrificing your own units | special | yes |

That makes 13. The last three and Summon are explained in `docs/abilities-demo.md` (open `index.html?abilities`
to try them).

The code for each one is in `game/js/core/abilities.js`. A new ability needs code there, and maybe one line
for the AI (`docs/ai.md`, "A new ability and the AI"); a new card with an existing ability needs nothing but
its block in `cards.js`.

## 7. Groups

A group is a word you choose. It only matters for **Summon**.
When a card with `ability: "summon"` is played, every card with the **same group** in your hand and your deck
comes onto the board too. The cards it brings don't need Summon themselves, only the same group, and their own
ability doesn't work when they're summoned.
Example: 3 copies of the Ghoul, all `group: "ghouls"`. Play one, the other two come with it.

## 8. How a card's power is counted

The `power` you write is the card's **base** power. On the board, the game works out the power it counts
with **right now**, in this order:
1. **Weather** on its row: it drops to 1.
2. **Buff units** in its row: +1 for each one (a buff unit doesn't lift itself).
3. A **horn** on its row: double all of that.

Example: an archer (4) in a sandstorm with 2 buff units in the row and a horn: 1 + 2 = 3, then 3 x 2 = **6**.
A **decoy** on a row always counts 0: buffs and horns skip it.
The number turns green on the board when it's higher than the base, red when it's lower.
The code: `powerOf` in `game/js/core/abilities.js`.

## 9. Common mistakes (the game prints them in the Console, F12)

| Wrong | Right | Why |
|---|---|---|
| `power: "4"` | `power: 4` | `"4"` is text: the score would join it (`"4" + "3"` = `"43"`) |
| `faction: "Old Mesopotamia"` | `faction: "mesopotamia"` | the faction field takes the id |
| `name: Desert Scout` | `name: "Desert Scout"` | text needs quotes |
| `desert scout: {` | `desert_scout: {` | an id can't have spaces |
| a missing comma at the end of a line | `faction: "mesopotamia",` | every line ends with a comma |
| `row: "melee"` | `row: "close"` | only the 3 row words work |
| `image: "Spearman.PNG"` for a file named `spearman.png` | spell it exactly | online, capitals matter |
| deleting a card that a deck still uses | change the deck too | `DEFAULT_DECK` in `deck.js` lists card ids |

## 10. Pictures

- Put the file in `game/assets/sm/`, write only its name in `image`.
- About 7:10, like 350 x 500 pixels. JPG around 40 KB each: with a hundred cards, big files make the game slow
  to load.
- Lowercase with `_`, no spaces: `assyrian_spearman.jpg`. Spaces do work, but they're easy to mistype, and web
  addresses turn them into `%20`.
