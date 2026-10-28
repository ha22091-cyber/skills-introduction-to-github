# Today: 2026-10-28

## Goal
**Milestone 1: a full match, from the coin toss to the end screen, against the AI.**
Built by Claude at your request, in your order: seats → game loop → Pass / Give up → default deck → animation.

## Done by Claude

### 1. Seats
- The state says `p1` / `p2` now (`match.p1`, `match.p2`), and a move says which seat made it:
  `{ type: "play", seat: "p1", uid: 17 }`. A move means the same thing on both computers, ready for multiplayer.
- `me` / `op` are only **places on the screen** (the zone ids in `index.html`). `view = { me: "p1", op: "p2" }`
  says who sits where; `renderBoard(match, view)` reads it.

### 2. The game loop (`game/js/core/game.js`)
- Phases (`match.phase`): `"coin"` → `"redraw"` → `"play"` → `"roundEnd"` → ... → `"matchEnd"`.
- All moves: `coin`, `redraw`, `keepHand`, `play`, `pass`, `giveUp`, `nextRound`. They're listed at the top of `game.js`.
- `isAllowed(match, move)` is the one check for every move: the right phase, your turn, the card in your hand,
  a free row for the horn. The board asks it too (which places glow, whether Pass is on).
- `newMatch()` lives in the engine now (it was `createPlayer` in `main.js`).
- **The AI** (`game/js/core/ai.js`): it tries every card on a copy of the match (`structuredClone`) to see what each
  one does to the score. Then it follows 5 simple rules (top of `choosePlay`): pass when you've passed and it's
  ahead · otherwise play the weakest card that wins · spies first · a horn on a row worth 8+ · weakest unit.
- **The screen side** (`game/js/ui/`):
  - `match-flow.js` (new) runs the match on screen: after each move it redraws, waits for the animation, shows
    banners, then asks the next player (the coin window, the redraw window, your hand, or the AI).
  - `coin-toss.js`, `redraw.js`, `end-screen.js`, `banner.js` (new): one window each. Looks: `game/css/match.css` (new).
  - Your profile glows on your turn; "Passed" shows above a profile; 👁️ next to "Hand" when that hand is revealed.
- **Hot-seat**: open `index.html?hotseat`. Two people, one screen: the board turns so whoever plays sits at the bottom.

### 3. Pass and Give up
- Both buttons send real moves now (hold 3 seconds, as before). Pass is switched off when it isn't your turn.

### 4. The default deck (`game/js/core/deck.js`)
- `DEFAULT_DECK`, 24 cards (22 units + 2 War Horns), used by both players: 2 Informant (Spy), 2 War Horn (Horn),
  2 Falconer (Reveal), 3 Ghoul (Summon), and 15 plain units.
- 2026-10-29: the **deck rules** are code now: `checkDeck()` in `deck.js` (at least 22 units, at most 10 specials,
  a real leader). `newMatch()` refuses a deck that breaks them; the deck builder will show the same messages.
- The 4 abilities on cards all work: Spy, Horn, Summon, Reveal. Reveal opens the card view on the opponent's hand;
  click their "Hand 👁️" to look again. If the AI plays it, a banner says it can see your hand.
- Not on any card yet (code exists): Revive (needs a "pick a card" window), Steal (a leader ability, milestone 2),
  Freeze and Rain (no weather cards).
- **Placeholder** until milestone 2: both leaders are Scheherazade, shown only (the crown can't be clicked).
  The loop didn't need a faction stub.

### 5. Card animation (`game/js/ui/animate.js`, new)
- Every card glides to its new place, never vanishes and reappears: hand → row, deck → hand (spy draws, Summon,
  redraw), the opponent's cards grow out of their "Hand" counter, and at the end of a round the cards slide to
  the discard piles.
- How: FLIP. Measure every card, redraw the board in its final state, then slide each card from its old place.
  (The reference does the opposite: it works out ahead of time where a card will land, with hand-tuned offsets.)

### Tested (in a copy of the game in Chrome, no window)
- Engine: 70 checks (every rule above, illegal moves rejected), plus **600 full matches** (300 AI vs AI,
  300 random legal moves): every card always accounted for (44), never more than 3 rounds, lives always match
  the winner. AI vs AI comes out about even.
- Screen: a script played whole matches by clicking (57 checks against the AI, 10 hot-seat), no Console errors.
  Screenshots of the coin, redraw, a round and the end screen looked right.
- Not watched: the motion itself (the test browser doesn't play animations). The checks only confirm each
  animation starts from the right place. **Watch it in Live Server.**

## Rules decided today (put them in `docs/rules.md` in your own words)
- 10 cards in the hand. Redraw: up to 2; the new card comes off the top first, then the old one goes back into
  the deck at a random spot.
- Coin toss: Player 1 calls heads or tails; the winner goes first in round 1.
- A turn = one card, or pass. After you pass, the opponent plays on until they pass too. When your turn comes and
  you have no cards, you pass by yourself.
- Higher total wins the round; the loser loses a life. A tie: both lose a life. Out of lives: the match is over;
  both at once (a tie in the last round): a draw.
- The round's winner starts the next round; after a tie, whoever didn't start the last one.
- After a round: every card on a row goes to the discard pile on **that side** (so a spy ends up in the
  opponent's pile), horns too, weather to whoever played it. No new cards. Reveal ends.
- Choices I made, change them if you like: the AI redraws plain units under 5 power; a spy on your row is doubled
  by your horn too (it's in your row).

## Your steps
- [ ] 1. Open with Live Server, **Ctrl+F5**. Play a match: Heads/Tails, swap a card, then play. Watch the cards fly.
- [ ] 2. Try `index.html?hotseat` too.
- [x] 3. `shuffle()` in `game/js/core/deck.js` (2026-10-29, finished together).
- [ ] 3b. `game/js/core/game.js`, `isAllowed`: a redraw needs a card left in the deck (look for `TODO(human)`).
- [ ] 4. `docs/rules.md`: sections 4–7 from "Rules decided today", plus 1–3 and the open questions.
- [ ] 5. Fix the folder's spelling: close VS Code, rename `Desktop\Age of Mithologyes` to `Age of Mythology`.
      (Claude's chat history is per folder: start a new chat after; this file carries everything over.)
- [ ] 6. Open **`Age of Mythology.code-workspace`** in VS Code (File → Open Workspace from File…).

## Open rule questions
- Horn: OK as a special card you place on a row? Should a unit be able to have it too? Its name ("Horn" is a draft).
- Spy: always 2 cards?
- Do cards brought in by Summon use their own ability too? (Now: no.) Does a revived card use its ability?

## Waiting for your decision
1. **Deck manager** `game/js/core/deck-manager.js` (proposed 2026-10-24): the deck lists (the default deck now;
   create, edit, check and save decks later for the deck builder). `deck.js` keeps only what a deck does in a match.
2. **Give up in a pause menu** (your idea, 2026-10-24): a menu in a top corner (single player) with sound and
   music on/off; in multiplayer maybe only a Give up button.
3. Known limit: Give up does nothing while the screen is busy (e.g. the AI playing on alone after you passed).
   Fix it with the pause menu?

## Decisions so far
- Cards: fixed size 85 x 122 on the board (leaders 94 x 134), 280 x 400 in the card view, 136 x 195 in the redraw
- Card pictures: about 7:10, e.g. 350 x 500 px, JPG around 40 KB, one picture per card
- Card face: power, row, ability on a faction ribbon (top-left, top to bottom); name, then quote, at the bottom
- Each faction gets a ribbon color (one line in `game/css/card.css`), or a ribbon picture later
- All factions' cards live in one file, `game/js/core/cards.js`; each card's `faction` field says which
  faction it belongs to (2026-10-27)
- Folders (2026-10-27): `core/` = rules, never touches the page (`document`); `ui/` = everything on screen
- Playing a card: pick it up, then click where it goes (2026-10-27)
- Seats (2026-10-28): the state uses `p1` / `p2`; `me` / `op` are only places on the screen
- Deck size (2026-10-29): no fixed number. The player picks the cards they want to play from all their cards
  (the `count` field in `cards.js` = copies they own). Like Gwent: **at least 22 unit cards, at most 10 special
  cards**, no largest size; the leader has its own slot (`MIN_UNITS`, `MAX_SPECIALS` in `deck.js`).
- Milestones (2026-10-28): **1** = a full match with the default deck (done, apart from your steps).
  **2** = factions, the faction menu, the deck builder, leader moves and abilities, faction perks and cards.

## Earlier sessions
- 2026-10-22: project skeleton, the 16:9 frame, `docs/rules.md` and `docs/screens.md` started
- 2026-10-23: the board (zones on board.jpg), cards, deck, hand, scores, design polish, right-click view
- 2026-10-24: leader cards and crowns, the card view, your row icons, the card factory, the checked card list
  (`create-card.js`), abilities with their code (Summon, Revive, Spy, Reveal, Steal, Freeze, Rain), Pass and
  Give up (hold 3 seconds), the sorted hand, the carved-screen design around the frame (`frame-design.css`;
  delete its line in `index.html` to get black bars back)
- 2026-10-27: files tidied (`core/` and `ui/`), playing cards (pick up, glowing places), the engine started
  (`applyAction`), Spy and Horn, scrolling in the card view

## Next (your order, 2026-10-29)
- **Step 1, now: test the game logic and loop.** Your steps above, then commit milestone 1.
- **Step 2: the faction & deck menu.** 2a: choose a faction and a ready-made deck, then play.
  2b: create and edit decks (the deck builder). Comes with milestone 2: leaders and the leader move, faction perks.
  Starts with the screen system (one page, one screen shown at a time).
  Needs from you first: factions (`docs/rules.md` section 8), leaders (section 9), each faction's cards and pictures,
  deck rules (deck size, copies per card, special-card limit), and the deck manager decision above.
- **Step 3: the main menu.** Single player, Multiplayer, Codex, plus Leaderboard (required; "Coming soon" until
  Firebase). With the Title screen: "Click to start" turns on fullscreen.

## Later, from the reference
- Sounds for actions, music with an on/off button (our own audio files, not YouTube)
- Keyboard: Space = pass, and more, using `e.key`

## Reminder
From the reference (The Witcher 3 art): `game/assets/board/boardvd.jpg` (the board in use) and the 3 row icons in
`game/assets/icons/` (`card_row_close.png`, `card_row_ranged.png`, `card_row_siege.png`), and the test
picture `game/assets/sm/lyria_rivia_caldwell.jpg` (on the Swordsman).
Fine for class; replace them before publishing.
