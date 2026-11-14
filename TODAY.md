# Today: 2026-10-29 (read this first when you're back)

## In one sentence
**Milestone 1 is finished:** a full match against the AI works, from the coin toss to the end screen, and the
engine is ready for multiplayer. Claude did all of it while you were away (you asked for this on 2026-10-29).

## New on 2026-11-13: a full review, and reports on your desktop
No game code changed today. Claude read the whole project, ran the tests again (0 card mistakes, 300 of 300 AI
matches, the clicked test), and wrote these, in **`Desktop\Age of Mythology - Reports 2026-11-13\`**:
1. `1 - Code review.md`: what's good, and 17 improvements in order.
2. `2 - Next steps.md`: where each required feature stands, a 5-week plan, what only you can decide.
3. `3 - Presentation notes (code and algorithms).md`: the ideas, the algorithms, real code for slides.
4. `4 - Going online (GitHub, Firebase, XAMPP, WAMP).md`: suggestion: Firebase Hosting + Authentication + Firestore.
5. `5 - Project management suggestions.md`.

And in **`Desktop\PR FILE\Characters found online (NOT in the game)\`**: 26 characters for the 4 factions, 23
free-licensed pictures, and a card idea for each. Nothing from it is in the game.

**The very next step:** play one Decoy, then "commit the Decoy and push", then "merge milestone-1 into main".
**Ask your professor:** can the backend be Firebase, or must it be PHP and MySQL (XAMPP)?

## New on 2026-11-09: the Decoy
- A new special card in every deck (neutral, you own 3; the default deck has 2). Click it, then click one of your
  units on the board: the unit comes back to your hand, the Decoy (power 0) takes its spot. Play the unit again to
  use its ability again. No icons on the card. Full write-up: **`docs/decoy.md`**.
- **Needs you:** play one Decoy and watch it (the glow, the two cards swapping places).
- The picture is the reference's `special_decoy.jpg` (see Reminder below).

## New on 2026-11-08: saved to GitHub, the factions renamed
- Everything is committed and pushed: branch `milestone-1` on GitHub (the repo is private). `main` is still old.
- The 4 factions have your names now: **Old Mesopotamia** (`mesopotamia`), **Arabs** (`arabs`), **Monsters**
  (`monsters`), **Kurds** (`kurds`). In `cards.js` write the id: `faction: "mesopotamia"`. Neutral cards
  (`faction: "neutral"`) go in every faction's deck. Ideas and perks: still to write (`docs/rules.md` section 8).
- You're writing the Old Mesopotamia cards. Claude is explaining `cards.js` one point at a time (points 1-2 done).
- **`docs/cards-guide.md`** (new): every field, type, row, faction and ability on one page, plus common mistakes.
- "Revive" is now called **Resurrection** (`ability: "resurrection"`, your name). Still not finished: the window
  to pick the card is missing, and it waits on your answers (the guide, section 6).
- The Ghoul card was deleted, and you took `ghoul: 3` out of the default deck (a placeholder deck): it loads
  again. The default deck is now 23 units + 10 specials. No card has Summon right now.
- **The warning box**: a deck that breaks a rule now shows a box inside the game, not the browser's
  "127.0.0.1:5500 says" box (that was the browser's `alert()`, not an error). `docs/deck-builder.md`, last section.
- Checked the whole deck builder in headless Chrome: it works. Your Spearman doesn't show up yet because of its
  `faction` (must be `"mesopotamia"`) - and its `power` must be `1`, not `"1"`.

## New on 2026-11-04: the deck builder, and a sunstroke/rain-animation detour
Full write-up: `docs/deck-builder.md`. In short:
- **Sunstroke**: Freeze was renamed/reskinned to Sunstroke (close row, same mechanic), with its own picture and
  animation (now a crossfade - see the update below). Rain's own look is still unresolved - the pale images you
  sent (`1-3.png`/`5-7.png`, identical files) look washed out next to the GIF's frames; tell Claude if that's
  the real look or a bad export.
- **The screen system exists now** (`js/ui/screens.js`, `showScreen(id)`): the game no longer jumps straight
  into a match. **You're greeted by the deck builder first.** `index.html?hotseat` / `?sandstorm` still skip
  straight to the board with the default deck, for fast testing.
- **The deck builder** (`js/ui/deck-builder.js`, `css/deck-builder.css`): collection panel, deck panel, a leader
  carousel with its ability written out, live stats with the reference's own icons. Click a card to move a copy.
  A **Play** button starts a match with whatever deck you're editing. No save/load (removed later the same day,
  see below) - `js/core/deck-manager.js` has that logic, ready but unused.
- Faction-agnostic on purpose (every card is still `faction: "neutral"`) - filtering by faction is a small
  addition once factions exist, not a rewrite.
- Not built: any multiplayer wiring. `startMatch()` now takes your deck as a parameter instead of hardcoding
  `DEFAULT_DECK`, specifically so a lobby can plug in two real players' decks later without changing this code -
  but no lobby, no second deck, nothing multiplayer actually runs yet.
- **Still missing a Title screen** (your idea: you'll build the HTML/CSS yourself, Claude confirmed one catch -
  turning on fullscreen needs a tiny bit of JS, since browsers only allow that from a real click, so it's not
  quite "just HTML," the rest can be). Once it exists, it goes in front of the deck builder the same way.

## Update, later on 2026-11-04: the deck builder's look, and smoother weather
- The deck builder went through two more passes after you said the first one "wasn't creative": it now sits on
  the same board picture as the match itself (`assets/board/boardvd.jpg`), the middle column has the same
  panel border as the two card panels, the leader is a real card with left/right arrows and its ability written
  out below (not a dropdown), and the stats use the reference's own icons (`assets/icons/deck_stats_*.png`,
  copied in on request - small gold glyphs, not character art, but still flag before publishing like
  `boardvd.jpg`). Save/load/delete was then removed again (your call: no database, probably not worth it yet).
- Rain and Sunstroke's animations were rebuilt, three times. First: the sprite-sheet flipbook (`steps()`) you
  said looked choppy became a 3-layer crossfade (three photos, each a third of a cycle out of phase). You then
  said that didn't look animated either - the 3 photos per effect are similar enough that a pure opacity
  crossfade barely shows. Added a slow side-to-side pan on each layer too (each photo sized 130% wide so there's
  room to pan within it), so there's an actual visible "something is moving" cue, the same job the sand's
  sliding clouds do.
- **Then a real bug, not a look complaint**: you said the weather picture stayed on the board after the round
  ended. Cause: the crossfade animates `opacity` directly on the row, and a CSS animation always beats the
  `.active`-controlled fade-out transition in `weather.css` - so once a weather card was ever played, that row's
  picture would crossfade forever, never actually fading away. The sand never had this (it only animates
  `transform`, never `opacity`, so its fade-out was never being fought). Fixed for Sunstroke by only applying
  the crossfade while `.active` is present - the animation itself stops the moment the round ends, handing
  `opacity` back to the normal fade. **Rain went back to the exact flipbook it had before** (your call - you
  said Sunstroke's crossfade+pan is good, Rain's wasn't), which never had this bug either (same reason: only
  `background-position`, never `opacity`).
- **Still open**: your 3-4 factions. You said Babylonian/Sumerian, Arab, Jinn (the monster/mythological side),
  and Kurdish - Claude proposed that as a 4-way split and is waiting on your confirmation plus a one-line idea
  and a passive perk for each (`docs/rules.md` section 8) before building the faction carousel.
- Hero cards (a 5th deck stat, capped at 2) and a special-card cap change to 5 were both raised, then both
  deferred/declined - no "hero" card type exists (`docs/rules.md` section 3 still blank), and the special cap
  stays at 10, matching the deck already built.

## Update, 2026-11-04 (evening): a fixed collection
- You now own a **fixed number of each card** (`count` in `core/cards.js`; samples for now, change them freely).
  The deck builder only moves copies between the collection and your deck, so you can't add more than you own.
- The number sits **at the bottom of each card**, under its name: copies left in the collection, copies in your
  deck. A collection card with no copies left **disappears**, and comes back when a copy leaves the deck.
  Details: `docs/deck-builder.md`, "A fixed collection".
- **Sounds in the deck builder**, like the reference: `card` when the mouse goes onto a card, `menu_buy` when a
  card goes into your deck, `discard` when it comes out. The two new files are from the reference (see Reminder
  below). **Nobody has heard them yet: please click a few cards.**

## Update, 2026-11-04 (night): the deck builder looks like the reference's
Full write-up: `docs/deck-builder.md`, "The reference's layout, factions, and the picker".
- Same layout as your screenshot: faction shield + name + perk on top, only **Change Faction** under it,
  "Card Collection" / "Cards in Deck" at the sides, 3 cards across, the stats stacked, **Start game** at the bottom.
- **Factions exist now** (`core/factions.js`): your 4 (Babylonian & Sumerian, Arab, Jinn, Kurdish), with
  placeholder perk text and a placeholder gold shield with their first letter. Every card is still neutral, so
  every faction shows the same cards until you give cards a faction in `cards.js`.
- **The picker** (`ui/picker.js`): Change Faction, or a click on the leader, opens a big chooser like the
  reference's carousel. Click the middle one to choose, a side one (or ← →) to look, Esc to close.
- **Removed**: the links at the top (how to play, codex, deck builder) and the carved-screen decoration in the side
  bars (`frame-design.css` is no longer linked; the file is still there). The end screen got a **Change deck**
  button, since the top link was the only way back to the deck builder.
- Tested in headless Chrome: 53 checks (layout, both pickers, keys, the faction filter, Start game, Change deck)
  plus screenshots. **Still needs you**: press Enter in the picker with a real keyboard once (a simulated key
  can't show that the button doesn't reopen it), and tell Claude the real perks/shields when you have them.
- Not built (your call: later): the mode screen before this one (Single player, Multiplayer, Codex, How to play).

## Important: the work is on a branch
All the new commits are on a branch called **`milestone-1`**, not on `main`.
- To see it: VS Code, bottom-left corner, it says `milestone-1`.
- To put it on `main` when you're happy with it: tell Claude "merge milestone-1 into main", or run
  `git checkout main` and then `git merge milestone-1`.
- Nothing has been pushed to GitHub.

## 2026-10-31: why sound played when no game was open (solved)
- **A second Claude session was open on this project**, and its real-time test played a match out loud in a hidden
  Chrome, with no window on screen. Claude's test scripts are muted from now on (`--mute-audio`). Keep only one Claude
  session open on this project, so two don't edit the same files.
- **The game was also still open in an Edge tab.** Windows sends the mouse and the wheel to the window under the mouse,
  even in the background. Fixed: **the game only makes sound while it's the active window** (`playSound` in `audio.js`).
  So if you click another window or the F12 tools, the game goes silent until you click back on it.
- Scrolling with the card view open plays `explaining` for each card, as you asked. With the view closed: no sound.

## New on 2026-10-31: sound (not committed yet)
Your 10 sounds are connected, in `game/assets/audio/sounds/`. The code is `game/js/ui/audio.js`.
- `card`: the mouse goes onto a card you can pick (your hand, the redraw window), or you pick it
- `common1` / `common2` / `common3`: a card is played on the close / ranged / siege row (yours and the opponent's)
- `explaining`: the card view opens or goes to another card (yours or the opponent's, discard piles too)
- `pass`: a player passes, also automatically
- `round1_start`: the Round 1 banner. Rounds 2 and 3 play the turn sound of whoever starts
- `round_win`: you win a round
- `turn_me` / `turn_op`: the "Your turn" / "Opponent's turn" banners

Waiting for your answers (Claude asked in the chat):
- Should `round1_start` play in every round?
- What should a lost round or a tie sound like? (Silent now.)
- Should `pass` play for both players? (Now: yes. The reference: only yours.)
- Should `card` also play on cards on the board? (Now: no.)
- Should we add sound and music on/off buttons?

No sound file yet for: the coin, the deal, War Horn, Spy, Summon, Reveal, the discard piles, the end screen.

Tested in headless Chrome: 40 checks that the right file is asked for at the right moment, and all 10 files open
and decode. **Nobody has heard it yet: please listen to one match.** Tell Claude if two sounds clash.

## New on 2026-10-31: the sandstorm and buff units (not committed yet)
**To see it right away, open `index.html?sandstorm`**: you're dealt the storm, 2 Battle Poets, 2 Archers and a Roc.
- **Sandstorm** (a weather card): every ranged card, on both sides, drops to power 1 until the round ends.
- **Buff units** (new ability, `buff` in `abilities.js`): every *other* unit in their row counts +1, in any weather.
  So in the storm: no buff 1, one buff 2, two buffs 3, and so on. A horn then doubles it: (1 + 2) x 2 = 6.
- The same rule works on all 3 rows: Freeze (close), Sandstorm (ranged), Rain (siege).
- One weather per row: a second one can't be played while the first is there. (The reference lets you play it and
  throws it straight in the discard pile.)
- SAMPLE cards to replace with your own: War Drummer, Battle Poet, Siege Master (buff units), Freeze, Sandstorm, Rain.
  The default deck is now 31 cards (26 units + 5 specials).
- **The picture:** `game/assets/weather/`. `sandstorm.png` is your picture 1. The two `sandstorm-drift` files are made
  from your pictures 1 and 2, so they loop with no visible join. Picture 3 is picture 1 on white, so it isn't used.
- **The animation:** layers of sand drift at different speeds (`css/weather-motion.css`). **To go back to the still
  picture, delete that file's line in `index.html`.** The wind's speed: the seconds in that file.
- Freeze and Rain only have a plain color on the row, until you have pictures for them. All three weathers are silent.

Tested: 146 engine checks, 600 full matches, and 43 clicked checks for the weather.
Checked again after the run was stopped by mistake: **nothing was lost** (it had already finished). A match played in
real time, with real mouse clicks, on this computer:
- All the sand layers move at real speed, at a steady 144 frames a second, the same as with no storm. With no graphics
  acceleration: 60 frames a second, also the same as with no storm.
- No seams at 10 window sizes, and the loop point can't be seen. The test does catch a picture that doesn't loop.
- Clicks and right-clicks reach the cards through the sand.
- One fix: the sand used to freeze while it faded out. Now it keeps drifting until it's gone.

**A person still has to judge how it looks: please watch `index.html?sandstorm` once.**

Your answers needed (Claude asked in the chat):
- Should a buff unit lift itself too? (Now: no, like the reference. One buff in the storm: the others 2, the buff unit 1.)
- "Every faction will have a different design": does that mean each faction has its own weather picture?
- A second weather on the same row can't be played while the first is there. OK? (The reference lets you play it and
  throws it straight in the discard pile, which wastes the card.)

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
- **2a:** choose a faction and a ready-made deck, then play. **2b: done** (2026-11-04) - create and edit decks,
  faction-agnostic until factions exist (`docs/deck-builder.md`).
- It comes with leaders (the leader move, once per match) and faction perks.
- The **screen system** now exists (`js/ui/screens.js`): one page, one screen shown at a time.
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
- A card's power (2026-10-31, `powerOf` in `abilities.js`), in this order: weather drops it to 1, each other buff unit
  in the row adds +1, a horn doubles the result
- Summon (2026-10-31, not committed yet): it plays every card with the same group from your **hand and your deck**.
  It's still one move with one sound, and those cards don't use their own ability. Like the reference's Muster.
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
- Music with an on/off button (our own audio files, not YouTube; goes in `game/assets/audio/music/`)
- Keyboard: Space = pass, and more, using `e.key`

## Reminder
From the reference (The Witcher 3 art): `game/assets/board/boardvd.jpg` (the board in use) and the 3 row icons in
`game/assets/icons/` (`card_row_close.png`, `card_row_ranged.png`, `card_row_siege.png`), and the test
picture `game/assets/sm/lyria_rivia_caldwell.jpg` (on the Swordsman), and since 2026-11-09 `game/assets/sm/decoy.jpg`
(the reference's `special_decoy.jpg`, byte for byte).
Also from the reference, byte for byte: all 12 sounds in `game/assets/audio/sounds/` (`card`, `common1`, `common2`,
`common3`, `explaining`, `pass`, `round1_start`, `round_win`, `turn_me`, `turn_op`, and since 2026-11-04 `menu_buy`,
`discard`).
Fine for class; replace them before publishing.
