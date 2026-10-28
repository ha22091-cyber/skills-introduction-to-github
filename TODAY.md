# Today: 2026-10-29 (read this first when you're back)

## In one sentence
**Milestone 1 is finished:** a full match against the AI works, from the coin toss to the end screen, and the
engine is ready for multiplayer. Claude did all of it while you were away (you asked for this on 2026-10-29).

## Important: the work is on a branch
All the new commits are on a branch called **`milestone-1`**, not on `main`.
- To see it: VS Code, bottom-left corner, it says `milestone-1`.
- To put it on `main` when you're happy with it: tell Claude "merge milestone-1 into main", or run
  `git checkout main` and then `git merge milestone-1`.
- Nothing has been pushed to GitHub.

## What was finished (one commit each, oldest first)
1. **The game loop** (from 2026-10-28, now committed): coin toss, redraw, turns, passing, rounds, lives,
   the AI, the end screen, hot-seat (`index.html?hotseat`), card animations, the 22-unit deck rules, the shuffle.
2. **Shared random seed.** All random things (shuffle, coin, redraw) now come from `game/js/core/random.js`.
   The same seed always gives the same match. Why: online, both computers must get the same decks.
3. **Card ids per match.** Every match numbers its cards from 1. Why: online, "card 17" must mean the same card
   on both computers.
4. **Dealing after the coin.** The hands are empty during the coin toss. After the coin lands, your 10 cards slide
   out of your deck one by one, and the opponent's fly as card backs to their "Hand" counter.
5. **Discard pile view.** Right-click a discard pile (yours or the opponent's) to see every card in it, starting
   with the newest. The box says "Your discard pile · 4 / 5". Use ← → or the wheel.
6. **Your redraw task** (`isAllowed` in `game.js`): a redraw needs a card left in the deck. Done.
7. **The shuffle**: already written together on 10-29; it now uses the shared seed. Done.
8. **`docs/rules.md` sections 4–7**: the match rules, written from your answers. Please read them once.
9. **Two small fixes:**
   - Give up now always works. Before, it was ignored while the screen was busy (for example while the AI
     played alone). Now it waits a moment and then ends the match.
   - When a player has no cards left, they pass by themselves, and a banner now says so.

## How it was tested
- Headless Chrome (a browser without a window) ran:
  - 93 engine checks and 600 full matches (AI vs AI, plus random moves);
  - 81 clicked checks in a match against the AI, and 10 in hot-seat;
  - 3 more full matches with the real shuffle.
- **No errors.** Screenshots of the coin toss (empty board) and of the discard pile view look right.
- Same seed + same moves gave exactly the same match, 30 out of 30 times. That's the test that matters for
  multiplayer.
- **Not seen by a person yet: the animations moving.** The test browser can't play them; it only checks that
  each one starts in the right place. Please watch them (step 1 below).

## What needs you
**Your steps (about 30 minutes)**
- [ ] 1. Open the game with Live Server and press **Ctrl+F5**. Play one full match. Watch:
      - the deal after the coin;
      - cards flying from your hand to a row;
      - the opponent's cards appearing;
      - the cards sliding to the discard piles after a round.
      Right-click a discard pile. Tell Claude if anything looks wrong.
- [ ] 2. Try `index.html?hotseat` (two players, one screen).
- [ ] 3. Read `docs/rules.md` sections 4–7. Change anything you don't like (the code will follow).
- [ ] 4. Merge `milestone-1` into `main` (see above).
- [ ] 5. Fix the folder's spelling: close VS Code, then rename `Desktop\Age of Mithologyes` to `Age of Mythology`.
      Claude couldn't do this: VS Code and the Claude chat were running inside that folder. Start a new Claude
      chat after renaming (this file carries everything over).
- [ ] 6. Open **`Age of Mythology.code-workspace`** in VS Code (File → Open Workspace from File…).

**Decisions (no rush, but before milestone 2)**
- **A tie in a round:** after a tie, the player who did NOT start the last round starts the next one. Claude kept
  this because you didn't choose; the reference does it a little differently (by round number). OK?
- **The coin:** the faces are placeholders (👑 heads, 📜 tails). Your own pictures? An Arabic theme, like
  "King or Writing"?
- **Open rule questions:**
  - Horn: is a special card you place on a row OK? Should units be able to have a horn too? Its final name?
  - Spy: always 2 cards?
  - Do cards brought by Summon use their own ability? (Now: no.) Does a revived card? (Revive has no card yet.)
- **Deck manager** (`game/js/core/deck-manager.js`, proposed 2026-10-24): a file for creating, checking and saving
  decks. Needed for the deck builder in step 2b.
- **Pause menu** (your idea, 2026-10-24): sound and music on/off, and Give up, in a top corner. Later.

## What didn't work / known limits
- Nothing failed in the end. Along the way, Claude found and fixed:
  - a flying card that could be measured in the middle of its flight;
  - card copies that weren't removed after flying to the discard pile.
- Left for the **multiplayer milestone** (on purpose, as you asked):
  - **C:** moves from the other computer must wait in a queue while the screen is busy (now they would be dropped);
  - **D:** `nextRound` must never be sent online (each computer does it itself).
- Online, someone who opens F12 could see the other player's hand. Fine for a class project; fixing it needs a server.
- Both leaders are Scheherazade, shown only. Leaders come with factions (milestone 2).

## Next step when you're back: Step 2, the faction & deck menu
- **2a:** choose a faction and a ready-made deck, then play. **2b:** create and edit decks (the deck builder).
- It comes with leaders (the leader move, once per match) and faction perks.
- It starts with the **screen system**: one page, one screen shown at a time.
- **Claude needs these from you first. They're your design:**
  - your 3–4 **factions**: a name, a one-line idea, and a perk each (`docs/rules.md` section 8);
  - the **leaders** and what each one does (section 9);
  - each faction's **cards** (name, row, power, ability), and which **pictures** to use;
  - your decision on the deck manager (above).
- After that, **step 3: the main menu** (Single player, Multiplayer, Codex, Leaderboard), with the Title screen
  ("Click to start" turns on fullscreen).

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
- Match rules (2026-10-28/29): written in `docs/rules.md` sections 4–7
- Deck rules (2026-10-29): the player picks from all the cards they own; **at least 22 unit cards, at most 10
  special cards**, no largest size; the leader has its own slot (`MIN_UNITS`, `MAX_SPECIALS` in `deck.js`)
- Multiplayer-ready engine (2026-10-29): all randomness from the match's seed (`random.js`); card ids counted
  per match. Online, only the moves need to be sent.
- Milestones (2026-10-28): **1** = a full match with the default deck (**done** 2026-10-29).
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
- 2026-10-28: the game loop (seats, phases, AI, coin toss, redraw, banners, end screen, hot-seat), Pass and
  Give up wired up, the default deck, card animations (FLIP)
- 2026-10-29: the shuffle, deck rules, then (while you were away) the shared seed, card ids per match, dealing
  after the coin, the discard pile view, the redraw rule, `docs/rules.md` 4–7, the Give up and auto-pass fixes

## Later, from the reference
- Sounds for actions, music with an on/off button (our own audio files, not YouTube)
- Keyboard: Space = pass, and more, using `e.key`

## Reminder
From the reference (The Witcher 3 art): `game/assets/board/boardvd.jpg` (the board in use) and the 3 row icons in
`game/assets/icons/` (`card_row_close.png`, `card_row_ranged.png`, `card_row_siege.png`), and the test
picture `game/assets/sm/lyria_rivia_caldwell.jpg` (on the Swordsman).
Fine for class; replace them before publishing.
