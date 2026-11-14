# The Decoy (added 2026-11-09)

A special card, like in Gwent: a scarecrow you swap with one of your units on the board. The unit goes back to
your hand, so you can **play it again and use its ability again**.

## How to play it
1. Click the Decoy in your hand. It rises, and **every unit on your rows glows** (not the whole row: each card).
2. Click the unit you want back. The Decoy flies into that unit's exact spot in the row, and the unit flies
   back into your hand. You hear the sound of that row.
3. That was your move: the turn goes to the opponent. Next turn you can play the unit again.

Esc, or a click anywhere else, puts the Decoy back, like any other card.

## The rules
- Only **units on your own rows**. Not the opponent's rows, not a horn, not weather, not another Decoy.
- A **spy the opponent put on your side** sits on your row, so you can take it. Then play it back onto their side
  to draw 2 cards yourself. (The Gwent trick. The AI does it too.)
- The Decoy **counts 0**. Weather, buff units and the horn don't change that.
- With no unit on your rows, the Decoy can't be played (nothing glows).
- When the round ends, it goes to your discard pile with the rest of the row. Resurrection can't bring it back
  (it only takes units).
- **Summon played again**: it only brings related cards that are still in your **hand or deck**. The first time
  it played, it already brought all of them to the board, so the second time nothing comes. Nothing special was
  written for this: it's how Summon already works.
- A Decoy is in every deck: it's `faction: "neutral"`, `count: 3`. The default deck has 2 (one Sandstorm and one
  Rain made room, since a deck holds at most 10 specials).

## No icons
The card shows only its picture and name: no ribbon, so no power, row or ability badge. The reference's Decoy
does carry one icon (`power_decoy.png`, a badge in the top-left corner). As you asked, ours has none.
How: in `card-factory.js`, `ABILITY_ICONS` has `decoy: false`. `false` means "no icons on purpose" (`null`
means "no icon file yet, show a placeholder"), and a card with `false` gets no ribbon at all.

## The code, file by file
| File | What changed |
|---|---|
| `core/cards.js` | The `decoy` card block (picture `assets/sm/decoy.jpg`) |
| `core/abilities.js` | The `decoy` ability. `targetsOwnUnit: true` tells the engine and the screen it needs a target. Its `onPlay` swaps the two cards with one `splice`. `powerOf` gives 0 to anything that isn't a unit |
| `core/game.js` | The move carries the target: `{ type: "play", seat, uid, target: 17 }`. `canPlayCard` checks that the target is a unit on your rows (`findOnRows`). `playCard` passes it to `onPlay` |
| `core/create-card.js` | The card check: a decoy must be `type: "special"` |
| `core/ai.js` | The AI tries the Decoy on every unit. It only uses it to take back your spy |
| `ui/play-card.js` | A place to click is now a CSS selector, so it can be one card (`#me-close .card[data-uid="17"]`) instead of a whole zone |
| `ui/card-factory.js` | No ribbon for the Decoy |
| `ui/match-flow.js` | The row's sound when a Decoy lands |
| `css/board.css` | `.card.target`: the glow on a unit you can swap |

Why the target is a **uid** (a number) and not the card itself: a move must mean the same thing on both
computers online, and "card 17" does. The engine looks the card up again and checks it, the same way it
checks every move.

## Tested
In headless Chrome: 11 engine checks (the swap, the score, buffs and horn on a Decoy, a Decoy on a Decoy, taking
a spy back and replaying it), 300 full AI-vs-AI matches with Decoys (no illegal move, every match finished; every
Decoy the AI played took a spy), and 12 clicked checks in a real hot-seat match (the glow, the swap, no icons, no
page errors). **Nobody has watched it yet: please play one Decoy.**

## The picture
`assets/sm/decoy.jpg` is the picture you sent. It's **byte for byte the reference's `special_decoy.jpg`**
(Witcher 3 art). Fine for class; replace it before publishing.
