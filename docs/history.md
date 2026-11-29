# History: decisions, tests, what was tried (for Claude)

Dated, newest last. Only what still explains WHY something is the way it is. Details of how things work live in the
topic files (see `README.md`). Merged on 2026-11-21 from the deleted `changes-2026-11-16.md`, `changes-2026-11-20.md`,
`abilities-demo.md`, `decoy.md`, `deck-builder.md`, `animations-and-banners.md`, `going-online.md`.

## 2026-11-04: deck builder, screens, collection
- Deck builder copies the reference's LOOK (3 columns, collection | leader + stats + Start game | deck), built with
  CSS grid + `--px` instead of the reference's hand-tuned % positions. Background = `boardvd.jpg` with a dark scrim.
- Save/load decks UI removed (user: no database yet). `core/deck-manager.js` (localStorage) kept, unused.
- Fixed collection: `count` per card = copies one deck may hold. Real rule in `checkDeck` (engine checks before
  every match, so it holds online); the UI just won't move a copy you don't have.
- `screens.js` + `showScreen(id)`; the end screen got "Change deck". The decorative frame CSS
  (`css/frame-design.css`) was unlinked, file kept.
- Picker (`ui/picker.js`): one carousel for choosing (faction, leader) and looking (card view, right-click).

## 2026-11-08: factions, warning box
- 4 factions: Old Mesopotamia `mesopotamia`, Arabs `arabs`, Monsters `monsters`, Kurds `kurds`, plus `neutral`.
- `alert()` replaced by an in-game warning box (`ui/warning.js`): alert leaves fullscreen and looks like a web page.

## 2026-11-09: Decoy
- Swap with one of YOUR units (it returns to hand; replay for its ability again). Counts 0. Can take back a spy the
  opponent put on your side. No icons on the card (user's wish: `ABILITY_ICONS.decoy = false` = no ribbon at all).
- Moves carry targets as **uids** (numbers), so a move means the same on both computers online.

## 2026-11-13/14: animations, faction looks, Gwent icons
- FLIP animations (remember positions, redraw, fly). Opponent's hand = fan of backs carrying uids. Numbers tick when
  the card lands. Gem breaks on a lost life.
- `css/factions.css`: `data-faction` gives colors, emblem (our SVGs), pennant, card back, ribbon band (reference
  files). Banners went back to the original black strip with gold lines on 2026-11-15 (user disliked faction banners).
- Gwent icons copied byte-for-byte for abilities that match a Gwent one (licensing table in README).

## 2026-11-14: Summon, Bond, Resurrection, Wish
- Bond named "Bond" because "Buff" was taken. Power order: weather → bond → buff → horn → boost (boost last).
- Resurrection: two-step move via `match.choice` + `{type:"choose"}`; reusable for any "pick a card" ability.
- Genie: pay with power SHOWN on board, overpay allowed, sacrifices go to your discard, Genie used once. Wish for sight
  shows ONE random card (user, 2026-11-15; Reveal changed the same way). Genie made neutral 2026-11-16.
- Open (never answered): wish costs 2/4/6; Genie leaves after one wish; fire burns your own units too.

## 2026-11-16 (Claude Fable session): seven abilities, AI levels, balance
- Added Possessed, Burden (Old Man), Agile, Avenger, Shapeshifter, Transformation, Scorch, Clear Weather.
- Old Man's squeeze lasts only while he's on the board (user's 2nd version); never rides the same card twice.
- Agile fix: forgets its chosen row when leaving the board (`leaveBoard`).
- Qareen 4 → 2 (at 4 it played like a plain 12).
- AI: `AI_LEVELS` hard/easy, picked at random per match; hard beats easy ~77%. `PLANS` got `until` (hold a card
  until it gains N).
- Starter deck (no weather, one of each easy ability) beat the old default deck ~84%: the old deck's 6 weather cards
  were why the AI felt too hard.
- Animations for Possessed (shadow, wisps, violet marks) and the Old Man (token `rider.svg`, squeeze, tumble off).
- Fairness test (AI vs AI, card vs a plain unit): Informant/Decoy strongest (67-68% vs plain 8/6); Avenger 63%;
  Genie/Hakim/Horn 55-61%; Qareen ≈ plain 10; most others fair; Clear Weather 33% (dead unless weather is played).
- Open: Gwent's Mardroeme stays beside the row, ours is used once; Possessed only on enemy units; Scorch burns both
  sides (Gwent's rule).

## 2026-11-17: each faction its own deck, summon groups, lobby
- Each faction keeps its own deck (reference instead empties the deck on faction change). Starter deck per faction =
  `STARTER_DECK` + `FACTION_STARTER_CARDS`. Not saved across reloads yet (comes with accounts).
- Summon groups the Gwent way: each member its own card, x1, named "Group - Name".
- Lobby prototype; menu demo v1 (brick wall + gate) rejected by the user → v2 (plain dark, epic buttons, embers).

## 2026-11-18: sign-in, watching, pictures
- Sign in only at Multiplayer; nickname + password, no email, any password length. Leaderboard removed from the
  main menu (it lives in the lobby).
- Watch screen: viewers see both hands (user's wish; cheating risk noted in multiplayer-plan).
- Card pictures standardized to 420×600 JPG (bad_wather 2.8 MB → 36 KB; square sandstorm cropped to 7:10).
- Online board must look like single player (the watch screen is a stand-in).
- Hosting: an earlier note suggested GitHub Pages (repo `github.com/hamzaaahmad67-png/AGE-OF-Mythology`, private,
  branch `milestone-1`, Pages needs GitHub Pro from the Student Pack and an Actions workflow with `path: 'game'`).
  The later decision is **Vercel** (multiplayer-plan.md).

## 2026-11-20: clean-up, Majnoon, Water of Life, Tablet of Destinies
- Deleted most imageless placeholder cards (cards only; every ability stays). Kept a few plain neutral units so each
  faction reaches 22 units (counts raised: Camel Rider/Archer/Catapult 5, Ifrit 3, Roc 2).
- Majnoon (special, user's picture): first replaced Blood Moon (Transformation), then the user wanted a curse that
  gains you something → new ability **Lured Away** (`lure`): the opponent's weakest unit moves to your same row; ties
  = you pick; needs an enemy unit. AI used it 21× in 20 test matches.
- **Activation** generalized: an ability with `activate()` "needs activation" (only Shapeshifter today).
  **Water of Life** = `transform` (renamed): activates every such card on a row. **Tablet of Destinies** = new
  `destiny`: activates one picked card. Icons drawn as SVG by Claude (Blender isn't reachable from Claude Code).
  Pictures: the user is looking for them.

## 2026-11-21: menu in the game, Firebase files, docs clean-up
- Menu moved into `index.html` (`#menu-screen`, `css/menu.css` all scoped under `#menu-screen` because the board
  also has a `.gem` class; animations prefixed `menu-`). Deck builder and end screen got "Main menu".
- `game/js/net/` (Firebase connection, accounts), `firebase/firestore.rules`, `firebase/README.md`, `firebase-test.html`.
- Docs reduced to: README, rules, cards-guide, ai, screens, multiplayer-plan, history.
- Lobby demo linked to Firebase login; Multiplayer opens "Play online" with two buttons, Create new account / Log in
  (user's design). Firestore rules confirmed published.
- **Game Master** account (`role: "gm"`, console only): sees the opponent's hand, takes cards from either deck or
  any card of the game into his hand, match controls. Built as engine moves (`type: "gm"`) so online can replay them.
- Icons: Blender is only reachable from the Claude app, not Claude Code, and the user's Blender usage is limited:
  icons are drawn as SVG by hand unless the user asks for Blender.

## 2026-11-27: no demo pages, codex and lobby inside index.html
- User: "from now on use index.html as the main thing... there's no demo anymore, it's the final version". The codex
  and the lobby became screens of `index.html` (fullscreen no longer breaks); `menu-demo.html`, `lobby-demo.html`,
  `codex-demo.html` deleted. Chosen over just renaming the pages: CLAUDE.md wants every screen in one page.
- The online match stays a reload (`index.html?match=<id>` / `?lobby`): `online-match.js` and `match-flow.js` assume
  one match per page load (listeners never removed), and reloading a match was already safe.
- Lobby CSS scoped with native CSS nesting (`#lobby-screen { ... }`) instead of renaming its many generic classes;
  the nesting's extra weight broke one deliberately weak `:where()` rule (the ♫ shrank), now kept outside the block.
  Found while moving: on the old page the leaderboard's `.leader` row rule also styled leader CARDS (renamed
  `.leader-row`), and `.deck` would have picked up the board's card-back `::before` (renamed `.deck-size`).
- Hosting: GitHub Pages of `AGE-OF-Mythology-test` switched by the user from `demo` to `main`; it worked (the site
  served `main`), but `main` and `demo` were the same commit, so nothing looked different.

## 2026-11-28: the Fish and the Kulullû, two-sided cards in the codex
- User: a card that, when the round ends or it's killed, turns into a more powerful card (like Gwent), with their
  two pictures, and "check the internet" for a mythological sea guardian. The engine's Avenger already did exactly
  this (since 2026-11-16, no card used it), so only two cards were added: Fish → Kulullû. Researched: Kulullû
  (Babylonian Fish-Man, one of Tiamat's eleven monsters, later protective) fit better than Bahamut (the cosmic fish
  under the earth) or the Dandan (a giant fish in the Nights): it guards, and it's Mesopotamian like the river carp.
- Picked by Claude, to confirm with the user: Old Mesopotamia, close row, power 2 → 8, one copy.
- Tested: engine (round end, wish sacrifice, Scorch, Decoy = no Kulullû, deck rules) and a real match on the board
  (Kulullû 8 on the row in round 2).
- Codex: two-sided cards flip in 3D (↻ button or F); count-0 back sides left out of the grid.
