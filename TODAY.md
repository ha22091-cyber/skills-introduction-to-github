# Today: 2026-10-27

## Goal
**Play cards onto the board, scroll through cards in the card view, and make the Spy and the Horn work.**
Built by Claude at your request.

## Done by Claude

### First: tidying up the files
- The `card-factory/` folder is gone. `card-factory.js` and `card-view.js` are in `game/js/ui/` now, and the
  icon tables (which icon file goes with each row and ability) are at the top of `card-factory.js` (they used
  to be `icons.js`). New icon = put the file in `assets/icons/`, write its name there.
- The rule for the two folders: `core/` = rules, never touches the page; `ui/` = everything on screen.

### Playing cards
- Click a card in your hand: it rises, and every place it can go glows. Click a glowing place to play it there.
  Click the card again, click anywhere else, or press Esc to put it back.
  - a unit: its own row · a spy: your **opponent's** row · the horn: the slot beside each of your rows that has
    no horn yet · weather (no weather card in the decks yet): the weather box
- No turns yet: you can play as many cards as you like. The opponent doesn't play (that's the AI, next).
- `game/js/core/game.js` (new): **the engine has started.** Every move is an action object,
  `{ type: "play", side: "me", uid: 17 }`, and `applyAction` is the one function that carries it out.
  `canPlay` says whether a move is allowed; the board asks it which places to light up, so a rule like
  "one horn per row" is written once. Your clicks go through `doMove` in `main.js`.
- `game/js/ui/play-card.js` (new): the clicking part (pick up, glow, put down).
- DEMO until the AI exists: the opponent starts with 4 plain cards on its close row, so you can right-click
  their side too.

### Spy and Horn
- Spy (`Informant`, SAMPLE card): goes on your opponent's row (its power counts for them) and draws you 2 cards.
- Horn (`War Horn`, SAMPLE special card, new ability): choose one of your rows; it sits in the slot beside the
  row and every unit in that row counts double. One horn per row. With weather on the row too: 1 × 2 = 2.
- Both are first in the sample decks, so they're in your starting hand while there's no shuffle.
- Cards on a row show the power they count with **right now**: green when higher than their own (horn),
  red when lower (weather).
- Special cards have their own look: no power or row on the ribbon, only the ability icon.
- The Summon placeholder icon is now 👥; the horn has 📯.
- `ROWS` (the three rows) is written once, in `cards.js`, and the other files use it.

### Card view: scroll through cards
- Right-click any card, yours or your opponent's: the big view opens. Then ← / →, the mouse wheel, or the
  arrows beside the big card go through the other cards **in the same place** (the same row, your hand, ...),
  left to right. "2 / 5" in the info box says where you are. Click or Esc closes it.

### Tested
- In a copy of the game in Chrome (no window), a script clicked through everything: 37 checks passed
  (spy draws 2 and lands on their row, horn doubles, second horn can't go on the same row, card view counts
  and arrows, no errors in the Console).

**Open rule questions** (answer in `docs/rules.md`):
- Horn: OK as a special card you place on a row (like the reference)? Should a unit be able to have it too?
  Does it go to the discard pile when the round ends? Its name: "Horn" is a draft, maybe something Arab-themed.
- Spy: right that its power counts for the opponent? Always 2 cards?
- Do cards brought in by Summon use their own ability too? (Now: no, they're just placed.)
- Does a revived card use its ability? How long does Reveal last? Steal takes the top card: OK?

## Your steps
- [ ] 1. Open with Live Server and reload with **Ctrl+F5**. The opponent has 4 cards on its close row.
- [ ] 2. Play an Informant: click it, then click the glowing opponent row. Your hand gets 2 new cards.
- [ ] 3. Play a War Horn on your close row, then a Swordsman there: it shows 16 in green, and the row says 16.
      Pick up the second War Horn: the close slot doesn't glow anymore.
- [ ] 4. Right-click an opponent card, then go through the row with ← →, the wheel and the arrows.
      Right-click a card in your hand and do the same.
- [ ] 5. `game/js/core/deck.js`: write `shuffle()` (look for `TODO(human)`). Reload a few times: your hand changes.
- [ ] 6. `docs/rules.md`, sections 1–7, plus section 9 (leaders) and the open questions above.
- [ ] 7. Fix the project folder's spelling: close VS Code, then rename `Desktop\Age of Mithologyes` to `Age of Mythology`.
- [ ] 8. Open **`Age of Mythology.code-workspace`** in VS Code (File → Open Workspace from File…).

## Waiting for your decision
1. **Deck manager** `game/js/core/deck-manager.js` (proposed 2026-10-24): the deck lists (starter decks now;
   create, edit, check and save decks later for the deck builder). `deck.js` keeps only what a deck does in a match.
2. **Give up in a pause menu** (your idea, 2026-10-24): a menu in a top corner (single player) with sound and
   music on/off; in multiplayer maybe only a Give up button.
3. **Seats for multiplayer** (2026-10-27, you said: later): the state says `p1` / `p2` instead of `me` / `op`,
   so a move means the same on both computers. `me` / `op` stay as places on the screen. Best done before the AI.

## Decisions so far
- Cards: fixed size 85 x 122 on the board (leaders 94 x 134), 280 x 400 in the card view
- Card pictures: about 7:10, e.g. 350 x 500 px, JPG around 40 KB, one picture per card
- Card face: power, row, ability on a faction ribbon (top-left, top to bottom); name, then quote, at the bottom
- Each faction gets a ribbon color (one line in `game/css/card.css`), or a ribbon picture later
- All factions' cards live in one file, `game/js/core/cards.js`; each card's `faction` field says which
  faction it belongs to (2026-10-27)
- Folders (2026-10-27): `core/` = rules, never touches the page (`document`); `ui/` = everything on screen
- Playing a card: pick it up, then click where it goes (2026-10-27)

## Earlier sessions
- 2026-10-22: project skeleton, the 16:9 frame, `docs/rules.md` and `docs/screens.md` started
- 2026-10-23: the board (zones on board.jpg), cards, deck, hand, scores, design polish, right-click view
- 2026-10-24: leader cards and crowns, the card view, your row icons, the card factory, the checked card list
  (`create-card.js`), abilities with their code (Summon, Revive, Spy, Reveal, Steal, Freeze, Rain), Pass and
  Give up (hold 3 seconds), the sorted hand, the carved-screen design around the frame (`frame-design.css`;
  delete its line in `index.html` to get black bars back)

## Next
- **The game loop**, in `game/js/core/game.js`: turns (you, then the opponent), pass, rounds, winning,
  a simple AI that sends moves through the same `applyAction`.
- Or the **game shell**: Loading → "Click to start" → fullscreen, custom cursor, main-menu buttons.

## Later, from the reference
- 1.2-second banners: coin toss, "Round start", "Your turn", "Opponent passed"
- Sounds for actions, music with an on/off button (our own audio files, not YouTube)
- Keyboard: Space = pass, and more, using `e.key`
- A "Passed" label

## Reminder
From the reference (The Witcher 3 art): `game/assets/board/boardvd.jpg` (the board in use) and the 3 row icons in
`game/assets/icons/` (`card_row_close.png`, `card_row_ranged.png`, `card_row_siege.png`), and the test
picture `game/assets/sm/lyria_rivia_caldwell.jpg` (on the Swordsman).
Fine for class; replace them before publishing.
