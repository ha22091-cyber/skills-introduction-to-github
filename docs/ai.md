# The AI (rewritten 2026-11-13/14)

File: `game/js/core/ai.js`. It only returns a move, like a click would; the engine checks it like any move.

## How it thinks
1. **Look** (`situation`): the lead, who has passed, whether it can afford to lose this round (a life to spare).
   It only looks at what a player at the table could know. It never peeks at your hand, unless it played a Reveal.
2. **Try** (`everyPlay`, `tryOut`): it plays every card it could on a **copy** of the match and sees what each
   does to the score. So it understands any ability that changes the score without being told about it.
3. **Decide** (`choosePlay`): a list of rules, in order.

## The rules
**When you have passed:**
- A1. It's ahead: it passes. (First a "last touch", see below.)
- A2. One card wins the round: it plays the weakest one that does.
- A3. It would take 3 or more cards, and it has a life to spare: it lets the round go and keeps its cards.
- A4. Otherwise it chases you, strongest card first.

**While you're still playing:**
- B1. It has seen your hand and you can't catch up any more: it passes.
- B2. Too far behind (3+ cards to catch up), with a life to spare: it lets the round go.
- B3. Ahead by 12 or more, with a life to spare: it passes, so you must spend cards to take the round.
- B4. A move worth more than its points: a spy (2 cards), a Decoy on your spy, a first Reveal.
- B5. A card it was holding back (horn, weather, Hakim, Genie), once it changes the score by 8 or more.
- B6. A unit: the weakest one that puts it ahead. If none can, the strongest.
- B7. Only held cards left: the best one, if it helps. Otherwise it passes.

**The last touch before passing** (only if another round is coming): a spy for 2 free cards, or its Decoy
taking a strong unit back off the board to play it again next round.

**Choosing** (Resurrection): it tries each card on offer and takes the one worth the most.
**The Genie:** it tries each wish with the cheapest sacrifice that pays for it.

## Changing it
`AI_SETTINGS`, at the top of the file:
| Number | Now | Meaning |
|---|---|---|
| `cardWorth` | 5 | what one extra card in hand is worth to it, in points |
| `holdUntil` | 8 | a held card is played once it changes the score by this much |
| `passLead` | 12 | the lead at which it passes (lower = it passes sooner) |
| `giveUpCards` | 3 | how many cards "too far behind" is (higher = it fights longer) |
| `rescuePower` | 5 | its Decoy takes back units at least this strong |
| `redrawBelow` | 5 | at the start, it swaps plain units weaker than this |

For an easier AI: `passLead: 99`, `giveUpCards: 99`, `rescuePower: 99`.

## A new ability and the AI
`PLANS`, right under the settings: one line per ability, only for what the score doesn't show.
| The ability... | Add |
|---|---|
| only changes powers or the score | nothing |
| brings cards, or tells you something | `extra: () => points` |
| is stronger later in the round | `hold: true` |
| needs a choice when played (a row, a target, a wish) | also a line in `everyPlay`, next to `rows`, `targets`, `wishes` |

## How strong is it
Against the AI it replaces, over 300 matches: **153 wins, 85 losses, 62 draws (64%)**. No illegal move and no
stuck match in 1,200 test matches. It is harder, not unbeatable: it never bluffs, and it plays the same way
every time.
