# Animations, faction banners, the card view (2026-11-13)

## 1. The animations
The idea didn't change (FLIP: remember where every card is, draw the board again, let each card fly from its
old place to its new one). What's new:

| What you see | How |
|---|---|
| **The opponent's hand**: a fan of card backs right of their leader. Cards fly into it from their deck, and out of it onto the board | Each back carries its card's `uid`, so the same FLIP code follows it. `board.js` (`showFan`), `css/board.css` (`#op-hand`) |
| **Cards turn over** in flight: out of a deck, out of the opponent's hand | A "cover" lies on the card for the first half of the turn (`turnOver` in `animate.js`) |
| **A long flight lifts** off the table and lands with a **flash** | A second small animation on top of the flight (`fly` in `animate.js`) |
| **The deal**: both decks deal at the same time, one card after another | `DEAL_GAP_MS` |
| **After a round**: the rows empty one card after another | `SWEEP_GAP_MS` |
| **Scores and powers tick over when the card lands**, with a pop (green up, red down) | `ui/effects.js`: it holds the old number until the landing |
| **A lost life**: the gem breaks when the round's result shows | `loseLife` / `breakGems` in `effects.js` |
| **Whose turn**: the profile's glow breathes | `css/match.css` (`turn-glow`) |

To tune it, the numbers at the top of `animate.js`: `MOVE_MS` (a flight, 500 ms), `LIFT`, `FAR`, the two gaps.

Removed: the old "card back flying to the Hand number". The number is still on the profile.

## 2. Each faction's look
One file, `css/factions.css`: 3 colors and an emblem for each faction. Anything with `data-faction="kurds"`
takes that faction's look. It shows in four places:

| Place | |
|---|---|
| **The banners** ("Your turn", "Opponent passed", "X won the round") | In that player's colors, a pennant at each end; yours come in from the left, the opponent's from the right. "Round 2" and a draw stay plain |
| **The pennant** | Deck builder title, faction picker (it replaces the gold shield with a letter) |
| **Card backs** | Both decks on the board, the opponent's hand, a card flying face down |
| **The ribbon** on every card | The faction's ribbon picture from the reference (2026-11-14), see below |

| Faction | Color | Card ribbon (reference file) | Emblem |
|---|---|---|---|
| Old Mesopotamia | lapis blue | `faction-band-realms.png` | the star of Shamash over a ziggurat |
| Arabs | emerald | `faction-band-scoiatael.png` | a crescent over crossed scimitars |
| Monsters | red (was violet) | `faction-band-monsters.png` | a flame with an eye |
| Kurds | orange gold (was crimson) | `faction-band-syndicate.png` | the 21-ray sun behind mountains |
| Neutral | grey | none: the plain drawn ribbon, like the reference's neutral cards | an eight-pointed star |

Monsters and Kurds changed color on 2026-11-14 so their banners, pennants and card backs match their ribbons.
A different ribbon for a faction: its `--f-band` line in `css/factions.css`.

## 2b. The card icons from the reference (2026-11-14)
Only for our abilities that work like a Gwent one, byte for byte, in `assets/icons/`
(the tables `ABILITY_ICONS` and `SPECIAL_ICONS` in `ui/card-factory.js`):

| Our ability | Gwent's | File |
|---|---|---|
| Summon | Muster | `card_ability_muster.png` |
| Bond | Tight Bond | `card_ability_bond.png` |
| Resurrection | Medic | `card_ability_medic.png` |
| Spy | Spy | `card_ability_spy.png` |
| Buff | Morale Boost | `card_ability_morale.png` |
| Horn (special card) | Commander's Horn | `card_special_horn.png` |
| Rain (special card) | Torrential Rain | `card_weather_rain.png` |
| Sandstorm (special card) | Impenetrable Fog (its ranged-row weather) | `card_weather_fog.png` |

A special card now shows its one icon at the top, where a unit's power is (like the reference).

**The sizes are the reference's large card's**: the ribbon 22% of the card's width (it was 32%), the power disc
and every icon 25%. They're 6 numbers at the top of the ribbon section in `css/card.css` (`--ribbon-width`,
`--badge-size`, ...), so a new card design only changes those.
Still placeholders: Reveal, Steal, Wish (no Gwent twin) and **Sunstroke**. It works like Gwent's Biting Frost,
but that icon is a snowflake. Options: the snowflake anyway, Gwent's sun icon (which means Clear Weather
there), or your own. The Decoy still shows no icons, as you asked.

- The 5 emblems are in `assets/factions/`. **I drew them (plain SVG shapes): they are not from the reference**,
  so they are safe to publish. To use your own, replace a file or change its `--f-emblem` line.
- The opponent now plays under a **random faction other than yours**, so you see another banner each match.
  Its cards are still the default deck's (`opponentDeck` in `match-flow.js`).
- The engine only got one new field: `player.faction`.

## 3. The card view
Right-click a card, anywhere (board, redraw, deck builder): it opens **big in the middle**, the other cards of
the same place at its sides, like Gwent's carousel. ← →, the wheel or a click on a side card moves; any click,
a right-click or Esc closes.

The cleaner way I chose: it **is the picker** (the faction and leader chooser) with nothing to choose. One
carousel, two jobs, so `card-view.js` shrank to "which cards to show". The old side panel is gone.

The cost: during a match it covers the board while it's open. If you'd rather keep the board visible in a
match, say so: the side panel can come back for the board only.

## Tested (headless Chrome)
A full clicked match with no errors and no leftover copies; screenshots of the deal, a card in flight, the
opponent's card turning over, the landing flash, both faction banners, the gem breaking, the rows emptying, the
card view, the faction picker. **The motion itself has not been seen by a person.**
