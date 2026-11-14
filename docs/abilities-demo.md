# The demo's abilities: Summon, Bond, Resurrection, the Genie's Wish (2026-11-14)

**To try all four right away, open `index.html?abilities`.** You're dealt a Genie, a Hakim, a Ghoul, two Shield
Brothers and some strong units, and two cards (a Roc, an Informant) already lie in your discard pile.

| Ability | In Gwent | Sample card | In one line |
|---|---|---|---|
| **Summon** `"summon"` | Muster | Ghoul (3, close, x3) | Play one, the whole group comes out of your hand and deck |
| **Bond** `"bond"` | Tight Bond (the handshake) | Shield Brother (4, close, x3) | Same group, same row: two count double, three count triple |
| **Resurrection** `"resurrection"` | Medic | Hakim (2, siege, x2) | Choose a unit in your discard pile: it is played at once |
| **Wish** `"wish"` | new (Scorch is one of its wishes) | Genie (special, Monsters, x1) | Choose a wish, pay for it by sacrificing your own units |

The four sample cards are in `cards.js` under "SAMPLE cards for Summon, Bond and Resurrection". The Ghouls,
Brothers and one Hakim are also in the default deck, so the AI plays them too. Rename or replace them freely.

## 1. Summon (your "group" ability)
- It was already built. I checked it against the reference's Muster: both pull **every card with the same group
  from your hand and your deck**, each onto its own row. Ours matches.
- The group is the `group` field in `cards.js` (`group: "ghouls"`). The card that calls needs
  `ability: "summon"`; the cards it calls only need the same `group`.
- The called cards **don't use their own ability** (they were called, not played). In Gwent it makes no
  difference, because the called cards all have Muster themselves.
- The name: it's one word in `abilities.js` (`name: "Summon"`). "Muster", "Call" or "Rally" would work too.

## 2. Bond (the handshake)
- Bond cards with the **same `group`**, in the **same row**, multiply each other: each one counts its power
  times how many of them are there. Three Shield Brothers (4): 12 + 12 + 12 = **36**.
- I named it **Bond**, because **Buff** is already taken: that's the +1 ability of the War Drummer.
- The order a card's power is counted in is Gwent's: weather (down to 1), then **bond**, then buff (+1 each),
  then the horn (double). So a bonded pair in weather counts 2 each, not 1.
- A card needs both `ability: "bond"` and a `group`. The game tells you in the Console (F12) if one is missing.

## 3. Resurrection
1. Play the Hakim onto its row.
2. A big carousel opens with **the units in your discard pile**. Click the middle one to choose it. You must
   choose: Esc doesn't close it.
3. The card flies from the discard pile to its row. Then the turn passes.

The rules, the same as Gwent's Medic:
- **Only units** come back (no special cards, so not the Genie or the Decoy).
- The card is **played, not just placed**: its ability happens. A spy goes to the opponent's side and draws you
  2 cards. A Summon card calls its group. A Hakim brought back by a Hakim lets you choose again.
- A spy your opponent played on **your** side lies in **your** discard pile after the round. You can bring it
  back and send it to their side.
- With no unit in your discard pile, nothing happens: the Hakim is just a 2.
- **With the Decoy**: take the Hakim back into your hand, play it again, choose again. This works, tested.

How it's built: it's a move in two steps. Playing the card sets `match.choice` (who must choose, from which
pile, which cards), and the turn waits: nobody can play or pass. Then the move `{ type: "choose", seat, uid }`
finishes it. Any future ability that needs a card picked can reuse this (`from` can be another pile).

## 4. The Genie's Wish
1. **Click the Genie** in your hand. A window shows the three wishes, each with its cost. A wish you can't pay
   for is greyed out.
2. **Click a wish.** Back on the board, your units glow. **Click the ones to sacrifice** (click again to take
   one back). The sum shows **on the Genie card, where the power is** ("3/6"), and in a bar under your hand.
3. When the sum reaches the cost, **Grant the wish** lights up. Esc or Cancel puts the Genie back: nothing has
   happened yet.

| Wish | What it does | Cost (sample) |
|---|---|---|
| Wish for sight | You see **one** card of the opponent's hand, picked at random. It opens big, then stays face up in their hand on the board for as long as they hold it | 2 |
| Wish for plunder | You take the top card of the opponent's deck (like Steal) | 4 |
| Wish for fire | The strongest unit on the board is destroyed; equally strong ones all go, on both sides (Gwent's Scorch) | 6 |

The rules I chose (yours to change):
- You pay with **the power a card shows on the board now**. A horned 4 counts 8; a card in bad weather counts 1.
- **Paying more than the cost is allowed** (a 6 pays for a cost of 5). Nothing is given back.
- Sacrificed units go to **your discard pile**, so a Hakim can bring one back later.
- The Genie has no power and doesn't stay on the board: it goes to your discard pile. Resurrection can't bring
  it back (only units).
- With no units on your rows, the Genie can't be played.
- **Sight shows one card, not the hand** (your call, 2026-11-14). It's a function, `seeCards(match, seat, count)`
  in `abilities.js`: the wish calls it with 1, and the leader ability you mentioned can call it with 2. When the
  AI is shown one of your cards, a banner tells you which.
- **Careful with fire:** it burns the strongest card on the whole board, and that can be your own. Sacrifice
  your strongest unit first, or use it when theirs is bigger.
- The Genie is `faction: "monsters"`, so only a Monsters deck can hold it (in the deck builder, take one
  special card out first: a deck holds 10).

**Pictures (2026-11-14):** each wish has a picture at the top of its button in the wish window. None is chosen
yet, so a dashed frame says "Picture coming soon". To add one: put the file in `game/assets/wishes/` (about 3:2,
like 600 x 400) and write its name in that wish's `image: ""` in `WISHES`, e.g. `image: "fire.jpg"`.

To change a wish or its cost: `WISHES` in `abilities.js`. Each wish is a block with `name`, `description`,
`cost` and the code that grants it. To add a fourth, copy a block: the window makes a button for each.

## Your questions
- **A better character than a genie?** A jinn granting wishes for a price is real Arab folklore, and it fits
  Monsters, so I'd keep it. If you want the sacrifice idea in Old Mesopotamia too: **Ereshkigal**, queen of the
  underworld. In the myth of Inanna's descent, nobody leaves her realm unless someone else takes their place,
  which is exactly "pay with a life to get something back". She would make a strong Resurrection or wish
  card for that faction.
- **Legendary cards** (can't be revived, burned or decoyed): not built, as you said. When you want them, it's
  one new field on a card and a check in three places.

## Open decisions (I picked the first option)
1. Wish costs 2 / 4 / 6, or other numbers?
2. Pay with the power shown on the board, or with the power printed on the card?
3. Does the Genie leave after one wish, or stay for all three?
4. Should the fire spare your own units?
5. A seen card stays face up while they hold it. Or only until the round ends?

## Where the code is
| File | What |
|---|---|
| `core/abilities.js` | `summon`, `bond`, `resurrection`, `wish`; `WISHES`; `scorch`; `powerOf` (the bond step); `comeIntoPlay` |
| `core/game.js` | the `choose` move, `match.choice`, checking a wish and its sacrifice (`wishOf`) |
| `core/ai.js` | the AI chooses what to bring back and which wish is worth its price (`docs/ai.md`) |
| `core/create-card.js` | the checks: Bond needs a group, Resurrection is a unit, the Genie is a special card |
| `ui/wish.js` | the wish window and the sacrifice step |
| `ui/match-flow.js` | opens the chooser when a card must be picked; the `?abilities` test match |
| `ui/picker.js`, `ui/card-view.js` | the carousel can now demand a choice (`required`) |
| `css/match.css` | the wish window, the bar, the red edge of a sacrificed card |

## Tested (headless Chrome)
- 73 engine checks: each ability alone and combined (bond with buff, horn and weather; resurrecting a spy, a
  Summon card, a Hakim; the Decoy on a Hakim; every way a wish can be refused; sight shows exactly one card).
- 600 full AI-against-AI matches with these cards, 300 of them with Genies: no illegal move, none stuck.
- One real match clicked through with all four abilities, and screenshots of the wish window, the sacrifice
  step and the chooser.
- **Not seen by a person yet.** Please play `index.html?abilities` once.
