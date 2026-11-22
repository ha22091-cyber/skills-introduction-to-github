# How the AI works, explained from zero

This explains the computer opponent in `game/js/core/ai.js`: what it does, how it decides, and which
algorithms it uses, in plain words. No knowledge of "AI" is needed. Part 11 lists the words to use in your
presentation, and part 16 is a ready-made slide plan.

## 0. In one minute
- The AI is a **normal function**. You give it the match, it gives back **one move**, like a click would.
- On its turn it does three things:
  1. **Look:** who's ahead, did you pass, can it afford to lose this round?
  2. **Try:** it plays **every card it could** on a **copy** of the match, and writes down how much each one
     changes the score.
  3. **Decide:** it goes down a **list of rules** in order, and the first rule that fits picks the move.
- It doesn't learn, doesn't guess randomly, and doesn't cheat. Its move goes through the same rule check as
  your clicks.
- It takes about **1 millisecond** to decide, then waits 0.7 seconds on purpose, so you can follow it.
- Against the first AI we wrote, it wins **61%** of the matches that have a winner.
- Since 2026-11-16 it has **two levels, hard and easy**, and each match picks one **at random** (part 12b). The
  hard one beats the easy one in about 3 matches out of 4.

## 1. What "AI" means in this game
When people say "AI" today they often mean ChatGPT, or a program that learned from millions of examples
(machine learning). **This is not that.**

In games, "the AI" simply means **the code that plays for the computer**. Ours is a set of rules we wrote by
hand, like the advice a good player would give a beginner: "if your opponent has passed and you're ahead,
stop playing cards". The computer follows that advice very fast and never forgets a step.

So it's **artificial** (a program) and it behaves **intelligently enough** to be a fair opponent. That's all
the word means here.

## 2. Where it lives, and when it runs
| What | Where |
|---|---|
| The AI itself | `game/js/core/ai.js` (about 420 lines). One function is used from outside: `chooseMove(match, seat, level)` |
| Who calls it | `game/js/ui/match-flow.js`. The AI always plays seat `p2` (the top of the screen), except in hot-seat |
| Which level | `match-flow.js` picks `"hard"` or `"easy"` at random when a match starts (`aiLevel`). To test one: open `index.html?ai=easy` or `index.html?ai=hard` |
| The wait | `AI_THINK_MS = 700` in `match-flow.js`: it "thinks" for 0.7 seconds, only so a person can follow |

What happens on the AI's turn:
```
match-flow.js: is it the AI's turn?  ── yes ──►  wait 0.7 s
        │
        ▼
ai.js: chooseMove(match, "p2")   ──►   a move, e.g. { type: "play", seat: "p2", uid: 17 }
        │
        ▼
match-flow.js: doMove(move)   ──►   game.js: applyAction checks the move and carries it out
```
The last step matters: **the AI's move goes through the same door as your click.** `applyAction` asks
`isAllowed` first, so the AI can't play a card it doesn't have or play out of turn. Even with a bug, it could
never break the rules: the engine would just refuse the move.

## 3. The big picture: Look, Try, Decide
```
                ┌───────────────┐
                │  1. LOOK      │   How far ahead am I? Did you pass? How many lives?
                └───────┬───────┘
                ┌───────▼───────┐
                │  2. TRY       │   Every card I could play, played on a COPY of the match.
                │               │   For each one: how much did my lead change?
                └───────┬───────┘
                ┌───────▼───────┐
                │  3. DECIDE    │   A list of rules, from the top. The first one that fits
                │               │   picks the move (or "pass").
                └───────┬───────┘
                        ▼
                   one move
```
A human player does the same thing at the table: look at the board, imagine each card, then follow a habit
("keep your strong cards for later"). The AI just does it with numbers.

## 4. Step 1: Look (`situation`)
Before deciding, the AI writes down a few facts about the match:

| Fact (in the code) | In plain words |
|---|---|
| `lead` | Its total score minus yours. `+5` = it's 5 ahead, `-4` = it's 4 behind |
| `theyPassed` | Have you passed this round? |
| `lifeToSpare` | Does it have 2 lives? Then it can lose this round and still play on |
| `theyHaveLifeToSpare` | Do you have 2 lives? |
| `deckLeft`, `theirDeckLeft` | How many cards are left in each deck (a spy draws from it) |
| `unseenInTheirHand` | How many cards of your hand it hasn't been shown (Reveal, the Genie's wish for sight). Only **how many**: it doesn't look at what they are |

Everything here is something a person at the table could know too.

## 5. Step 2: Try (`everyPlay`, `tryOut`): the heart of the AI
### The idea: a photocopy of the match
The whole match is one JavaScript object: both hands, decks, rows, scores, lives. The AI makes a **perfect
copy** of it with `structuredClone`, plays one card **on the copy**, and looks at the score on the copy. The real
match doesn't change. Then it throws the copy away and tries the next card.

This is the key line (`tryOut` in `ai.js`):
```js
const copy = structuredClone(match);   // a photocopy of the whole match
applyAction(copy, move);               // play the card on the copy, with the real rules
return leadOf(copy, seat) - leadOf(match, seat);   // the "gain": how much the lead changed
```
The number it gets back is the move's **gain**.

Why this is clever: the AI doesn't need to know what each ability does. A horn doubles a row? A bond doubles
two cards? Weather drops everything to 1? It doesn't matter. It plays the card on the copy with the **real
rules**, and simply reads the new score. When you add a new ability that changes the score, the AI understands
it automatically.

### An example
The AI has 5 points on the board (a Camel Rider), you have 9. So its lead is **-4**. Its hand:

| Card | What happens on the copy | Gain |
|---|---|---|
| Archer (4) | +4 on its ranged row | **+4** |
| Swordsman (8) | +8 on its close row | **+8** |
| Informant (3, spy) | goes to **your** side: +3 for you | **-3** |
| War Horn on the close row | the Camel Rider counts double: 5 → 10 | **+5** |
| War Horn on the ranged row | no units there | **0** |
| War Horn on the siege row | no units there | **0** |

### Cards that need a choice
Some cards are tried several times, once for each choice:
- **The horn:** once for each of the 3 rows (see the table above).
- **The Decoy:** once for each unit on its rows it could take back.
- **The Genie:** once for each of the 3 wishes (and, for each wish, the cheapest sacrifice: see below).
- **Resurrection:** on the copy, it also makes the best choice from the discard pile, so the gain includes the
  card that comes back.

On average the AI tries about **8 copies** of the match per decision; with a horn and a Decoy in hand, a few
dozen. It still takes about 1 millisecond.

### The Genie's sacrifice: the cheapest way to pay
To pay a wish's cost, the AI compares two ways (`cheapestSacrifice`):
1. **One card that pays it alone:** the weakest unit whose power reaches the cost.
2. **Several small cards:** the weakest ones, one after another, until the cost is reached.

It keeps whichever gives away less power. Example: the wish for fire costs 6, and its units show 2, 3, 5 and 8.
Way 2 takes 2 + 3 + 5 = 10. Way 1 takes the 8 alone. 8 is less than 10, so it sacrifices the 8.

## 6. A move's value: gain + extra (`PLANS`)
The score doesn't show everything. A spy **loses** you 3 points (gain -3), but **draws you 2 cards**, and two
cards are worth a lot more than 3 points. So each ability can have a line in `PLANS` that adds **extra** points
for what the score can't see:

| Ability | Extra value | Why |
|---|---|---|
| Spy | 2 cards × 5 = **+10** | Each extra card in hand counts as 5 points (`cardWorth`) |
| Steal | 1 card = **+5** | One card taken from your deck |
| Reveal (leaders only) | **+1**, while you hold a card it hasn't seen | Seeing one of your cards is worth a little |
| Decoy on your spy | 2 cards × 5, minus the spy's power | It takes your spy back and plays it on your side next turn |
| Genie: plunder / sight | +5 / +1 | Like Steal and Reveal |
| The Old Man (Burden) | up to **+3**, only with someone to ride | The copy shows his first squeeze; the ones still to come are worth up to 3 more. A tiny bit more for a stronger victim, so he picks your strongest close unit |
| Avenger | half the power of the card it calls in round 1, a quarter while a next round is possible, **0** in a last round | That card only comes when the Avenger leaves the board, at the end of the round: it only helps if there's a next round |

So the move's **worth = gain + extra**. The Informant above: -3 + 10 = **7**.

`PLANS` can also say **`hold: true`**: "this card gets better if you wait". A horn doubles more units later in
the round; weather hurts more when the other side has more cards down. The AI keeps these cards until they
change the score by **8 or more** (`holdUntil`). Held cards: the horn, the 3 weathers, Resurrection, the Genie,
Scorch, Clear Weather.

A held card can have **its own number** instead of 8, with `until`:

| Card | `until` | Why |
|---|---|---|
| Possessed (Qareen) | **8** | Its own 2, plus half of a 6 taken from you and given to it (3 + 3). On an empty board it would only be a plain 2, so it waits for a victim worth 6 or more |
| The Old Man | **3** | His own 2 plus the first squeeze: he's played as soon as you have a close-combat unit to ride |
| Transformation (Blood Moon) | **6** | One Shapeshifter turning (3 → 9) is enough |

(These were added on 2026-11-16. Before, the AI played the Qareen and the Old Man on an empty board, where they did
almost nothing, and kept Clear Weather until it had nothing else left.)

Abilities that only change the score need **no line**: trying them on the copy already shows everything they
do. That's Summon, Buff, Bond, Agile (each row is tried) and the Shapeshifter.

**One card, several ways to play it.** Agile (2 rows), the horn (3 rows), Possessed (each enemy unit): each way is
a separate option. Before the rules compare cards ("the weakest card that's enough"), the AI keeps only each card's
**best** way (`bestOfEachCard`). Without that, a test showed it putting the Desert Rider on a row hit by
Sunstroke, because "worth 1" looked like "the weakest card that's enough".

## 7. Step 3: Decide (`choosePlay`): the list of rules
The rules are checked **from the top**. The first one that fits wins, and the others aren't looked at.
```
Did you pass?
│
├── YES: only this round's result matters now
│   ├── A1  I'm ahead ................................. pass (the round is won)
│   ├── A2  one card puts me ahead .................... play the WEAKEST card that does
│   ├── A3  it would take 3+ cards (and I have a life
│   │       to spare), or it's impossible ............. give the round up: pass
│   └── A4  otherwise ................................. play my strongest card, keep chasing
│
└── NO: you're still playing
    ├── B1  too far behind (3+ cards), life to spare .. give the round up: pass
    ├── B2  ahead by 12 or more, life to spare ........ pass: now YOU must spend cards
    ├── B3  a move worth more than its points
    │       (a spy, a Decoy on your spy) .............. play it
    ├── B4  a held card now gives 8 or more ........... play it
    ├── B5  a unit ..................................... the WEAKEST unit that puts me ahead;
    │                                                    if none can, the strongest
    │                                                    (the easy AI: always the strongest)
    └── B6  otherwise ................................. the best remaining card if it helps, else pass
```
(Until 2026-11-15 there was one more rule at the top of B: "I saw your whole hand and you can't catch me: pass".
Reveal now shows one card, not the whole hand, so that rule could never happen any more, and it was taken out.)

The ideas behind the rules:

| Rule | The idea a good player would tell you |
|---|---|
| A2, B5: the **weakest** card that wins | Win with as little as possible, and keep the big cards for later rounds |
| A3, B1: **give up a round** | You have 2 lives. Losing a round on purpose, while you keep more cards than your opponent, is how you win rounds 2 and 3. This is the most important trick in Gwent-like games |
| B2: **pass with a big lead** | Let the opponent spend their cards to catch up |
| B3: spies **first** | Extra cards are worth most early, while there's time to play them |
| B4: **hold** horn and weather | They get stronger the more cards are on the board |

### The "last touch" before passing (`lastTouch`)
Just before it passes, if another round is coming, the AI checks for **one free move** that costs nothing it
needs this round:
- a spy (2 free cards for the next round), or
- the Decoy taking one of its **strong** units (5 or more) back into its hand, to play it again next round.

It only does this if it **stays ahead** afterwards (or if it's giving the round up anyway).

### How many cards to catch up? (`cardsToCatchUp`)
Rules A3 and B1 need to know "how many cards would it take me to get ahead?". The AI estimates it the quick
way: it takes each card's best gain, sorts them from biggest to smallest, and adds them up one by one until the
lead turns positive. Example: 22 behind, cards worth 8, 7, 6, 5, 4: after 8, 7, 6 it's still 1 behind, after
the 5 it's ahead. **4 cards.** That's 3 or more, so with a life to spare it gives the round up.

It's an estimate: it doesn't count combos (two cards that boost each other).

## 8. Before the match, and when a card must be chosen
- **The redraw** (`chooseRedraw`): it swaps its weakest plain unit (no ability, power under 5), up to 2 times.
- **Resurrection** (`bestChoice`): it tries **each** card in its discard pile on a copy, and takes the one worth
  the most. Example: Swordsman (8) → worth 8. Informant (spy, 3) → -3 + 10 = worth 7. It brings back the
  Swordsman, by one point.

## 9. A whole turn, step by step
The situation from part 5: you have 9 points, the AI has 5 (lead -4), you haven't passed, both have 2 lives.
1. **Look:** lead -4, you haven't passed, it has a life to spare.
2. **Try:** Archer +4, Swordsman +8, Informant -3 (+10 extra = 7), Horn +5 / 0 / 0 (held).
3. **Decide:**
   - A1 to A4: skipped, you haven't passed.
   - B1: how many cards to catch up 4 points? The Swordsman alone (+8). 1 card, not 3: it doesn't give up.
   - B2: it's behind, so no.
   - **B3: the Informant is worth 7 (more than its points). It plays the spy.** ✔
4. The move `{ type: "play", seat: "p2", uid: ... }` goes to `applyAction`, the spy lands on your side, and
   the AI draws 2 cards.

Another situation: **you passed with 20 points**, the AI has 14 (lead -6), and holds an Archer (4), a Roc (7),
a Swordsman (8) and an Ifrit (8). Rule A2: the cards that win are the Roc (+7 → lead +1), the Swordsman and the
Ifrit. It plays the **Roc**, the weakest one that wins. Next turn it's ahead, so rule A1: it passes. It won the
round by one point and kept both 8s for the next round.

## 10. Is it fair? Does it cheat?
- **It can't break the rules:** every move goes through `isAllowed` and `applyAction`, like yours.
- **It doesn't look at your hand.** It only knows a card of yours after a Reveal or the Genie's wish for sight
  showed it, the same as you would. (It doesn't use that card in its decisions yet.)
- **It doesn't know the order of the decks.** It only reads the score from its copies.
- **It doesn't get extra time or extra cards.** The 0.7 second wait is only for you to follow.

## 11. The algorithms, by name (for your presentation)
| Name | What it means here | Where |
|---|---|---|
| **Rule-based AI** (a decision list) | Hand-written "if this, then that" rules, checked in order. The first that fits wins | `choosePlay` |
| **Simulation / one-move lookahead** | It plays each possible move on a copy of the game and looks at the result. The game's own rules are used as a "forward model" | `tryOut`, `everyPlay` |
| **Generate and test** | Generate every legal move, test each one, keep the best | `everyPlay` + `isAllowed` |
| **Evaluation function (heuristic)** | One number for how good a move is: worth = gain + extra. A *heuristic* is a rule of thumb, like "one card = 5 points" | `PLANS`, `AI_LEVELS` |
| **Difficulty by parameters** | The same rules for both levels; only the numbers change (how big a lead before it passes, ...) | `AI_LEVELS` |
| **Greedy choice** | Take what's best right now, without searching all combinations: the cheapest sacrifice, the catch-up count | `cheapestSacrifice`, `cardsToCatchUp` |
| **Deterministic** | The same situation always gives the same move. No dice | the whole file |

What it is **not** (good to say, it shows you know the difference):
- **Not machine learning:** it never learns, nothing is trained.
- **Not minimax:** it doesn't imagine **your** answer to its move. Minimax (used for chess) needs to know every
  move the other player could make; here your hand is hidden, which makes that much harder.
- **Not Monte Carlo tree search** (thousands of random games played in its head). That would be stronger and
  much slower; ours decides in about 1 ms.

## 12. How good is it? (measured)
| Test | Result |
|---|---|
| Against the first AI (from October), 300 matches (measured again on 2026-11-15, after the Reveal change) | **154 wins, 98 losses, 48 draws.** Leaving the draws out: it wins **61%** (154 of 252) |
| Legal moves | **No illegal move and no stuck match** in more than 2,500 test matches (AI against AI, all abilities, including the 8 added on 2026-11-16) |
| Speed | About **1 ms per decision** (0.9 ms on average, 95% under 1.7 ms), on this PC |
| Work per decision | About **8 copies** of the match tried, a few dozen at most |
| Moves per match | About 28 decisions per match |

The first AI (October) had only 6 rules. The new one adds giving up a round on purpose, passing with a big
lead, holding horn and weather, the last touch before passing, and the new abilities. That's where the 61%
comes from. (It was 64% before 2026-11-15: the default deck changed, as the Falconer lost Reveal.)

Measured again on 2026-11-16, after the two levels and the new `PLANS` lines (AI against AI, 500 to 1,000 matches
each, draws left out):

| Test | Result |
|---|---|
| Hard against easy, both with the default deck | hard wins **77%** |
| Hard against easy, both with a deck holding every ability | hard wins **76%** |
| Hard against hard, same deck (a check: it should be about 50%) | **49%** |
| The AI's ability checks (33 small boards: "does it play the Qareen on your strongest unit?", "does it keep the Old Man when your close row is empty?", ...) | **33 of 33** right, for both levels |
| Legal moves | still **no illegal move and no stuck match** |

### 12b. Why was it hard to beat? The deck, mostly
On 2026-11-16 you asked whether the AI was hard because it's that good, or because the deck was bad. Measured:
**mostly the deck.** The default deck you started with had 40 cards, 6 of them weather (which hurts both sides,
and in the tests each weather card was worth less than a plain 5), and 2 Falconers (a plain 2).

| Match-up (AI against AI) | Wins, draws left out |
|---|---|
| The new starter deck against the default deck, both hard | starter **84%** |
| Starter deck played by the **easy** AI against the default deck played by the **hard** AI | easy **41%** |
| Default deck played by the easy AI against the default deck played by the hard AI | easy **27%** |

So a weaker player with the starter deck now wins about 2 matches in 5 against the hard AI, against 1 in 4
before. The deck builder starts with the starter deck since 2026-11-16 (`docs/screens.md`, "Deck builder"). The AI still
plays the default deck.

## 13. Its limits, and what could come next
Honest limits (good answers when someone asks "can it be beaten?"):
- **One move ahead only.** It doesn't think about your answer. It may put a big close-combat card down right
  before you play Sunstroke.
- **No memory.** It doesn't remember which cards you've already played (good players do).
- **Predictable.** The same situation always gives the same move. A player who learns its habits can beat it.
- **Rough estimates.** "One card = 5 points" and the catch-up count are rules of thumb, not exact.

Ideas for later (good for a "future work" slide):
- **A level chosen by the player** (a menu choice) instead of at random, or a third level in between: one more
  block in `AI_LEVELS` (see below).
- **A little randomness,** so it's less predictable.
- **Remember played cards,** to guess what you still hold.
- **Look two moves ahead,** imagining your best answer.

## 14. Changing it
### Its numbers: `AI_LEVELS`, at the top of `ai.js`
One block of numbers per level (it was one block, `AI_SETTINGS`, until 2026-11-16). `chooseMove` takes the
level's block before it decides; every rule then reads its numbers from there (`settings.passLead`, ...).

| Number | Hard | Easy | Meaning |
|---|---|---|---|
| `cardWorth` | 5 | 2 | what one extra card in hand is worth to it, in points (easy cares less about spies) |
| `holdUntil` | 8 | 3 | a held card (horn, weather, ...) is played once it changes the score by this much (easy plays them early, when they do little) |
| `passLead` | 12 | never | the lead at which it passes (lower = it passes sooner). Easy never passes early to save cards |
| `giveUpCards` | 3 | never | how many cards "too far behind" is (higher = it fights longer). Easy never gives a round up |
| `rescuePower` | 5 | never | its Decoy takes back units at least this strong before passing. Easy never does |
| `redrawBelow` | 5 | 3 | at the start, it swaps plain units weaker than this |
| `strongestFirst` | no | yes | rule B5: the strongest unit each turn, instead of the weakest one that's enough. Easy spends its big cards in round 1 |

("never" is `Infinity` in the code: a number nothing can reach.)

The easy AI uses the **same rules** as the hard one. It's easy because it plays like a beginner: it spends its
strong cards early, never keeps cards for the next round, and plays its horn and weather when they barely help.

To make a level easier or harder, change its numbers. To add a third level, copy a block, give it a new name
(`normal: { ... }`), and add that name to the random pick in `startMatch` (`match-flow.js`).

### A new ability: `PLANS`, right under the settings
One line per ability, only for what the score doesn't show:
| The new ability... | Add to `PLANS` |
|---|---|
| only changes powers or the score | nothing |
| brings cards, or tells you something | `extra: () => points` |
| is stronger later in the round | `hold: true` |
| is wasted until the board is right (a target to hit, a card to turn) | `hold: true, until: points` (the gain at which it's worth playing) |
| needs a choice when played (a row, a target, a wish) | also a line in `rowChoices` or `targetChoices` (or, for something new, in `everyPlay`) |

## 15. The functions in `ai.js`, in one line each
| Function | Job |
|---|---|
| `chooseMove` | The door: redraw, a choice, or a turn? Sends the question to the right function |
| `chooseRedraw` | Which cards to swap at the start |
| `situation` | Step 1: the facts (lead, passed, lives, ...) |
| `everyPlay` | Step 2: every possible move, with its gain, extra and hold |
| `rowChoices`, `targetChoices` | The rows and the cards a card could pick, to try each one |
| `bestOfEachCard` | Each card only once, its best way to be played, before rules compare cards |
| `tryOut` | Plays one move on a copy and measures the gain |
| `bestChoice` | Which card to bring back with Resurrection |
| `cheapestSacrifice` | Which units to pay a wish with |
| `choosePlay` | Step 3: the list of rules |
| `lastTouch`, `touchWorth` | One free move before passing |
| `cardsToCatchUp` | How many cards to get ahead |
| `strongest`, `best` | Pick the option with the highest number |

## 16. For your presentation
### Three slides
1. **"How the computer plays":** the Look → Try → Decide picture (part 3), and "about 1 ms per decision".
2. **"It tries every card on a copy":** the 3 lines of `tryOut` (part 5) and the example table. Say: "It uses
   the real game rules on a photocopy of the match, so it understands every ability, even new ones."
3. **"Rules a good player would follow":** the rule tree (part 7). Point at A3/B1 and say: "it gives up a round
   on purpose to keep more cards for the next ones."

### Questions you may get
| Question | Short answer |
|---|---|
| Is it machine learning? | No. It's a rule-based AI with a one-move simulation. It doesn't learn |
| Does it cheat? | No. Same rule check as the player, and it never looks at your hand. It only knows a card a Reveal or a wish showed it, like you would |
| Why not minimax, like chess? | Your hand is hidden, so it can't list your answers. Our approach is simple, fast (1 ms) and strong enough |
| How do you know it's good? | 300 test matches against the first version: 154 wins, 98 losses, 48 draws (61% of the decided ones). No illegal move in over 2,500 matches |
| How do you add a new card? | A card with an existing ability needs nothing. A new ability needs at most one line in `PLANS` |
| Can it be easier or harder? | It has two levels, hard and easy, picked at random each match. They use the same rules with different numbers (`AI_LEVELS`). Hard beats easy in about 3 matches out of 4 |
| Why was it so hard to beat at first? | Mostly the deck: our first default deck was full of weather that hurt its owner. With the new starter deck, a beginner-style player wins about 2 matches in 5 against the hard AI, against 1 in 4 before (part 12b) |

## Words used here
| Word | Meaning |
|---|---|
| **Algorithm** | A fixed list of steps that solves a problem |
| **Heuristic** | A rule of thumb: good enough, quick, not always perfect ("a card is worth 5 points") |
| **Simulation** | Trying something on a copy to see what would happen |
| **Lookahead** | Looking at what a move leads to before making it. Ours looks one move ahead |
| **Greedy** | Taking the best option right now, without checking every combination |
| **Deterministic** | Same input, same output, every time |
| **Evaluation function** | The formula that turns a move into one number (here: gain + extra) |
| **Minimax** | A classic game AI that assumes the opponent always plays their best answer. Not used here |
