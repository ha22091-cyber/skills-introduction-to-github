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
| `count` | How many copies the player owns (the most one deck can hold) | a whole number: `3`. `""` for leaders. `0`: nobody owns it, only an ability brings it into a match (the card an Avenger calls, a Shapeshifter's true form) |
| `quote` | A short line under the name in the card view | any text, or `""`. It can't contain `"` (an apostrophe `'` is fine) |

Two more fields, **only** on the cards whose ability needs them (write them after `quote`):

| Field | For | What you write |
|---|---|---|
| `summons` | an Avenger: the card that takes its place when it leaves the board | a card id: `summons: "anqa"` |
| `transformsInto` | a Shapeshifter: its true form | a card id: `transformsInto: "ghoul_unveiled"` |
| `legendary` | a Legendary unit (immune to weather, Scorch, buffs, horns, and card abilities) | `legendary: true` |
| `images` | a card that randomly picks one of several pictures each match | `images: ["form_1.jpg", "form_2.jpg"]` |

## 3. The types: there are 3

| Type | What it is | Row? | Power? | Count? |
|---|---|---|---|---|
| `"unit"` | A fighter. It goes on one of your rows and its power counts for your score. Most of a deck. | yes | yes | yes |
| `"special"` | No row, no power: the ability is the whole card. Cards today: Genie, Majnoon, Water of Life, Tablet of Destinies, Clear Weather, Decoy, Sandstorm, Rain. | `""` | `""` | yes |
| `"leader"` | One per deck, in its own slot. Click it during your turn to use its ability once per match. | `""` | `""` | `""` |

Deck rules: **at least 22 units**, **at most 10 specials**, and **1 leader** (it doesn't count in either).

## 4. The rows: there are 3

Each player has 3 rows on their side of the board.

| Row | Idea | The weather that hits it |
|---|---|---|
| `"close"` | the front line: swords, spears, melee | Sunstroke (the ability exists; no card has it since 2026-11-20) |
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

## 6. The abilities: 26

All of them work. Since the 2026-11-20 clean-up many have **no card** using them (the sample cards were deleted):
they come back as soon as a card gets the ability. "Card now" = the card using it today.

| `ability:` | Name | What it does | Goes on | Card now |
|---|---|---|---|---|
| `"summon"` | Summon | Also plays every card with the same `group` from your hand and your deck (called cards don't use their own ability) | unit (needs a `group`) | none |
| `"pack"` | Pack | Also plays every card with the same `group` from your hand and your deck. When **every** member of the group in `cards.js` is on your board together, each counts double (miss even one, and none are buffed) | unit (needs a `group`) | Ghoul pack (Scavenger, Stalker, Ravager, Hunter) |
| `"spy"` | Spy | Goes on the **opponent's** row (its power counts for them) and draws you 2 cards | unit | none |
| `"reveal"` | Reveal | You see **one** card of the opponent's hand, picked at random. It stays face up for you while they hold it | **leader only** (warned otherwise) | Scheherazade (leader abilities can't be used in a match yet) |
| `"steal"` | Steal | Takes the top card of the opponent's deck into your hand | unit or leader | Shahryar (leader) |
| `"crimson_flame"` | Crimson Flame | Choose one on an enemy row: deal 6 spread fire damage, or ignite it with Scorching Embers for 3 turns (1 damage/turn). Your strongest unit gains +1 boost for each unit destroyed | **leader only** | The Red King (Monsters leader) |
| `"buff"` | Buff | Every *other* unit in its row counts +1, even in bad weather | unit | none |
| `"horn"` | Horn | You choose one of your rows: every unit in it counts double. One horn per row | special | none |
| `"sunstroke"` | Sunstroke | Every close card, on both sides, drops to power 1 until the round ends | special | none |
| `"sandstorm"` | Sandstorm | The same, for ranged cards | special | Sandstorm |
| `"rain"` | Rain | The same, for siege cards | special | Rain |
| `"decoy"` | Decoy | You choose a unit on one of your rows (not one the Old Man rides): it goes back to your hand, the decoy (power 0) takes its place. Can take back a spy the opponent put on your side. No icons on the card | special | Decoy |
| `"resurrection"` | Resurrection | Choose a unit from your discard pile: it is played at once, and its ability happens too. Only units. Nothing there: just a unit | unit | none |
| `"graverobber"` | Graverobber | Choose a unit from your **opponent's** discard pile: it is played on your side at once, and its ability happens too (skips legendary units). Nothing there: just a unit | unit | Al-Sa'luwa |
| `"bond"` | Bond | Bond cards with the same `group` in the same row: two count double, three triple (Gwent's Tight Bond) | unit (needs a `group`) | none |
| `"wish"` | Wish | The Genie: choose a wish (sight 2 / plunder 4 / fire 6: `WISHES`), pay by sacrificing your own units (power shown on the board, overpaying allowed). Needs a unit on your rows | special | Genie |
| `"possess"` | Possessed | Pick a unit on the opponent's side: it loses half its power (rounded down, fixed at that moment), this card gains it | unit, **Monsters only** | none |
| `"burden"` | The Burden | Rides an enemy close-combat unit: -1 at the start of each of their turns (never below 0); that unit can't be Decoyed. When he leaves the board it gets the power back; played again, he picks a card he hasn't ridden | unit | Old Man of the Sea |
| `"agile"` | Agile | You choose: close-combat row or ranged row. Its `row` must be one of them; it forgets the choice when it leaves the board | unit | Assyrian Horseman |
| `"avenger"` | Avenger | When it leaves the board, the card in its `summons` field appears on its row (a new card, not from the deck): at the end of the round, burned by Scorch, sacrificed for a wish. NOT when a Decoy takes it back to the hand | unit (needs `summons`) | Fish → Kulullû (2026-11-28) |
| `"shapeshift"` | Shapeshifter | **Needs activation**: activated (Water of Life on its row, or the Tablet on it), it becomes the card in its `transformsInto` field | unit (needs `transformsInto`) | Desert Stranger → Ghoul Unveiled |
| `"transform"` | Water of Life | Pick one of your rows: **every** card there that needs activation is activated. Used once | special | Water of Life |
| `"destiny"` | Tablet of Destinies | Pick **one** card on your rows that needs activation: it is activated. Can't be played without one | special | Tablet of Destinies |
| `"lure"` | Lured Away | The opponent's **weakest** unit (power shown now) walks to **your** side, same row. Ties: you pick (AI: the match's random). Needs an enemy unit. The lured unit ends in your discard pile | special | Majnoon |
| `"scorch"` | Scorch | The strongest unit(s) on the board burn, on both sides | special | none |
| `"clear"` | Clear Weather | All the weather leaves the board | special | Clear Weather |
| `"eye"` | An Eye for an Eye | The strongest enemy unit in its row, if stronger, is lowered to this card's power (fixed at that moment, picks by itself) | unit, **Mesopotamia only** | none (2026-11-24) |
| `"scribe"` | Royal Scribe | When it's **destroyed** (Scorch, a wish's sacrifice; not the end of a round), its owner draws a card | unit, **Mesopotamia only** | none (2026-11-24) |
| `"gardens"` | Hanging Gardens | Weather doesn't hurt its row on its side: every card there keeps its full power | unit, **Mesopotamia only** | none (2026-11-24) |

**"Needs activation"** (2026-11-20): an ability with an `activate(match, unit, row)` function in `abilities.js`
waits to be woken by the Water of Life or the Tablet. Only the Shapeshifter has one today; a new waiting card only
needs its own `activate`, and both specials work on it (`needsActivation`, `sleepers` in `abilities.js`).

**Flags** an ability can carry in `abilities.js` (the engine, the board and the AI all read them): `goesToOpponent`
(spy), `chooseRow` (horn), `rows` (agile), `targetsOwnRow` (water), `targetsOwnUnit` (decoy), `targetsEnemyUnit` +
`enemyRows` + `canTarget` (possess, burden), `targetsSleeper` (tablet), `luresWeakest` (lure), `playsAnywhere`
(scorch), `clearsWeather`, `needsWish`, `weatherRow`; hooks `onPlay`, `onChoose`, `onTurnStart`, `onDestroyed`, `activate`.
A new ability with a pick needs: the flag in `abilities.js`, a check in `canPlayCard` (`core/game.js`), the glowing
places in `placesFor` (`ui/play-card.js`), its choices in `targetChoices`/`rowChoices` (`core/ai.js`), maybe a
`PLANS` line, its icon in `ui/card-factory.js`, and a type check in `core/create-card.js`.
Try abilities with `index.html?abilities` (a test deck; you're dealt the ability cards).

The code for each one is in `game/js/core/abilities.js`. A new ability needs code there, and maybe one line
for the AI (`docs/ai.md`, "A new ability and the AI"); a new card with an existing ability needs nothing but
its block in `cards.js`.

## 7. Groups

A group is a word you choose. It only matters for **Summon**.
When a card with `ability: "summon"` is played, every card with the **same group** in your hand and your deck
comes onto the board too. The cards it brings don't need Summon themselves, only the same group, and their own
ability doesn't work when they're summoned.
Example: the 3 Ghouls, all `group: "ghouls"`. Play one, the other two come with it.

**How to write a group, the Gwent way** (since 2026-11-17): every member is **its own card**, with its own picture and
`count: 1`, and its name is the group's name, a dash, then its own name. Like the reference's "Crone - Brewess",
"Crone - Weavess", "Crone - Whispess":

```js
ghoul_qutrub: {
	name: "Ghoul - Qutrub",       // "Group - Name"
	...
	ability: "summon",
	group: "ghouls",              // the same word on every member: this is what links them
	image: "ghoul_qutrub.jpg",    // each member has its own picture
	count: 1,                     // one copy of each member
	...
},
```
In the deck builder, each member is a separate card (x1), next to the others if you write their blocks one after
another in `cards.js`. To add a fourth Ghoul: copy a block, give it a new id and a new name after the " - ".
(Before, the Ghoul was one card with `count: 3`: three copies with the same picture.)

## 8. How a card's power is counted

The `power` you write is the card's **base** power. On the board, the game works out the power it counts
with **right now**, in this order:
1. **Weather** on its row: it drops to 1.
2. **Bond**: times the number of Bond cards of its group in the row.
3. **Buff units** in its row: +1 for each one (a buff unit doesn't lift itself).
4. A **horn** on its row: double all of that.
5. Its **boost** (what Possessed took or gave, the Old Man's squeeze): added last. Never below 0.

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
| deleting a card that a deck still uses | change the deck too | `DEFAULT_DECK`, `STARTER_DECK` and `FACTION_STARTER_CARDS` in `deck.js` list card ids |

**A new card for a faction:** if a new player should start with it, also add it to that faction's line in
`FACTION_STARTER_CARDS` (`core/deck.js`), e.g. `arabs: { desert_scout: 2 },`. Each faction has its own deck in the
deck builder (`docs/screens.md`, "Deck builder").

## 10. Pictures

- Put the file in `game/assets/sm/`, write only its name in `image`.
- **420 × 600 JPG** (7:10, the card's exact shape; the card crops anything else with `background-size: cover`),
  about 30-70 KB. Crop first so you choose what stays.
- Lowercase with `_`, no spaces: `assyrian_spearman.jpg`. Online servers treat capitals as different letters.
- Where each existing picture comes from (and which may not be published): `docs/README.md`, "Asset licensing".
