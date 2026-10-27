# Today: 2026-10-24

## Goal
**Leader cards on the board, the crown that shows if the leader's ability is still available, and the card view
on the right side.** Built by Claude at your request.

## Done by Claude
- Fixed: the page was broken (nothing on the board). An unfinished change left `main.js` asking for a deck
  that no longer existed. Finishing the change fixed it.
- Leader cards: two SAMPLE leaders (Scheherazade, Shahryar) in `game/js/core/cards.js`; each deck in
  `game/js/core/deck.js` names its leader. A leader card fills its slot (94 x 134), has a gold border, and
  shows a crown in place of power (leaders have no power or row).
- Crown light (on the crown next to each leader slot): lit while the leader's ability can still be used, dark
  after. On for both players from the start. DEMO until the engine exists: click your leader to use it.
- Card view: right-click a card and it slides in big on the right side of the board, with its row, power
  and ability text under it. The board stays visible; right-click another card to switch; click or Esc closes.

### Second part: your row icons, and the card factory
- Your 3 row icons are on the cards: each card shows the icon of its own row.
- `game/js/core/cards.js`: now only the list. **Updated later today:** every card is a block with the same
  10 fields in the same order (like the reference's layout, with our field names); copy a block to add a card.
  `count` (how many copies the player owns) is empty until the deck builder. `game/js/core/create-card.js`
  checks every card when the game loads: a missing or misspelled field, or a value like row "clsoe", shows as a
  clear red message in the Console (F12).
- `game/js/card-factory/` (new folder):
  - `icons.js`: which icon file goes with each row and ability. New icon = put the file in `assets/icons/`, write its name here.
  - `card-factory.js`: puts picture + icons + name + quote together into a card.
  - `card-view.js`: the big card on the right (it used to be in `game/js/ui/card.js`, which is gone).

### Third part: abilities with their code
- `game/js/core/abilities.js`: each ability now has its name, its description, and the code that makes it
  work (`onPlay`, and `onChoose` for Revive). Logic only: nothing on the board uses it until the engine exists.
- New: Freeze and Rain (both players' close / siege cards count as 1 until the round ends). All weather
  abilities share one method; to add one, copy a block and change name, description and row.
- Summon brings cards of the same `group` (the Ghoul has `group: "ghouls"`). Revive lets you choose
  (the game waits in `match.choice`; the choice window comes with the engine).
- Row scores now use `powerOf`, so weather lowers them.
- Tested: every ability run once in a test copy; each did what its description says.

### Fourth part: Pass and Give up buttons
- Right of your leader, one under the other (only your side: online, each player sees their own).
- Clickable, but they don't do anything yet: each click prints the move it will become, e.g.
  `{ type: "pass", side: "me" }`. The engine will apply it (and send it to the other player online):
  Pass = you're done for this round, the opponent keeps playing until they pass too; Give up = you lose at once.
- Hold to use: hold a button for 3 seconds; its label counts 3, 2, 1. Let go or move off it to cancel
  (`holdToConfirm` in `game/js/ui/board.js`, like the reference's buttons). Later: keyboard keys (Space = pass).
- Your hand is sorted on screen: weather cards on the left, then weakest to strongest (strongest on the right);
  same power is sorted by name, so copies sit together.
- **Not decided yet (your idea):** move Give up into a pause menu in a top corner (single player), with sound
  and music on/off; in multiplayer maybe only a Give up button.

### Fifth part: the space around the game
- Tries that didn't fit, removed: Ishtar Gate bricks; drawn stained-glass windows (too cartoony).
- Now: a carved wooden screen (mashrabiya) of eight-point stars with warm light shining through the holes,
  faint hints of rose and teal (stained-glass color), soft diagonal sunbeams, and a thin gold line with a deep
  shadow around the game. All in `game/css/frame-design.css`, drawn in code (no image files). At 16:9 there
  are no bars, so nothing shows. New tries go in the same file.
- **To go back to black bars:** delete the `frame-design.css` line in `game/index.html` (it has a comment above it).

**Open rule questions** (answer in `docs/rules.md`):
- Do cards brought in by Summon use their own ability too? (Now: no, they're just placed.)
- Does a revived card use its ability? How long does Reveal last? Steal takes the top card: OK?
- Weather cards need their own look (no power or row) when we make the first one.

## Your steps
- [ ] 1. Open with Live Server. Check: both leaders are in their slots and both crowns glow.
- [ ] 2. Right-click a card, then another one. Right-click your leader. Click anywhere to close.
- [ ] 3. Click your leader: your crown goes dark. Reload the page to light it again.
      (If something ever looks broken right after an update, reload with **Ctrl+F5**: it skips the browser's cache.)
- [ ] 4. `game/js/core/deck.js`: write `shuffle()` (look for `TODO(human)`). Reload a few times: your hand changes.
- [ ] 5. `docs/rules.md`, sections 1–7, plus section 9 (leaders: what they do, how often).
- [ ] 6. Fix the project folder's spelling: close VS Code, then rename `Desktop\Age of Mithologyes` to `Age of Mythology`.
- [ ] 7. Open **`Age of Mythology.code-workspace`** in VS Code (File → Open Workspace from File…).

## Waiting for your decision (Claude's proposals, 2026-10-24)
1. ~~Card factory folder~~: done.
2. ~~Developer-friendly card file~~: done. One file per faction comes once your factions have names.
3. **Deck manager** `game/js/core/deck-manager.js`: the deck lists (starter decks now; create, edit, check and
   save decks later for the deck builder). `deck.js` keeps only what a deck does during a match.

## Decisions so far
- Cards: fixed size 85 x 122 on the board (leaders 94 x 134), 280 x 400 in the card view
- Card pictures: about 7:10, e.g. 350 x 500 px, JPG around 40 KB, one picture per card
- Card face: power, row, ability on a faction ribbon (top-left, top to bottom); name, then quote, at the bottom
- Each faction gets a ribbon color (one line in `game/css/card.css`), or a ribbon picture later

## Earlier sessions
- 2026-10-22: project skeleton, the 16:9 frame, `docs/rules.md` and `docs/screens.md` started
- 2026-10-23: the board (zones on board.jpg), cards, deck, hand, scores, design polish, right-click view

## Next (pick one)
- **Game shell:** Loading → "Click to start" → fullscreen, custom cursor, and your two nav links become
  main-menu buttons (right now they lead to pages that don't exist).
- **The game loop:** the engine (`game/js/core/game.js`): play a card, pass, rounds, winning, a simple AI.

## Later, from the reference
- 1.2-second banners: coin toss, "Round start", "Your turn", "Opponent passed"
- Sounds for actions, music with an on/off button (our own audio files, not YouTube)
- Keyboard: Space = pass, and more, using `e.key`
- Pass and Give up buttons, a "Passed" label

## Reminder
From the reference (The Witcher 3 art): `game/assets/board/boardvd.jpg` (the board in use) and the 3 row icons in
`game/assets/icons/` (`card_row_close.png`, `card_row_ranged.png`, `card_row_siege.png`), and the test
picture `game/assets/sm/lyria_rivia_caldwell.jpg` (on the Swordsman).
Fine for class; replace them before publishing.
