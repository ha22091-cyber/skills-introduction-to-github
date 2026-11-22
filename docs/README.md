# docs/: project knowledge for Claude (read this first)

Written for Claude (an AI assistant working on this project), not for the user. The user asks Claude; Claude reads
these files to answer. Keep them factual, current and short. When something changes, update the file that owns
the topic (table below) and `history.md` if it's a decision. Last cleaned up: 2026-11-21 (7 older docs merged here).

## Which file owns which topic
| File | Owns |
|---|---|
| `README.md` (this) | index, current state of the project, conventions, asset licensing, open questions |
| `rules.md` | **the user's own** game-rules blueprint (their words; partly empty on purpose). Don't rewrite it; suggest edits |
| `cards-guide.md` | writing cards in `cards.js`: fields, types, rows, factions, **every ability** (ids, flags, rules, decisions) |
| `ai.md` | the computer opponent (`core/ai.js`): rules list, PLANS, levels, measurements. Written for the user's presentation |
| `screens.md` | screens and UI systems: menu, deck builder, board, animations, card view, picker, demo pages |
| `multiplayer-plan.md` | multiplayer, accounts, Firebase, lobby, leaderboard, Vercel, XAMPP: decisions + design + status |
| `history.md` | dated decisions, balance test results, what was tried and dropped |
| `icon-brief.md` | a brief the user pastes into the **Claude app** (which has Blender) to make the card icons: style, sizes, file names, Priority A (missing) and B (replace Witcher icons). When PNGs come back, wire them in `ui/card-factory.js` (ROW_ICONS, ABILITY_ICONS, SPECIAL_ICONS) |
| `../firebase/README.md` | **user-facing**: Firebase setup steps, data model, rules file |
| `../CLAUDE.md` | the project brief and the working agreement (how to help the user) |
| `../TODAY.md` | the user's session notes. **The user updates it; Claude doesn't** (2026-11-17). Some links in it point to docs deleted on 2026-11-21: ignore them |

Not docs but kept: `Multiplayer Guide 1 - Firebase and GitHub Pages.docx`, `Multiplayer Guide 2 - XAMPP over the
router (LAN).docx`: Word guides for the user (2026-11-18, not in git). Their content is covered by `multiplayer-plan.md`.

## Current state (2026-11-21)
- **Playable:** `game/index.html` opens on the Title screen ("Click to start" → fullscreen) → Main menu → Single
  player / Deck builder → deck builder → Start game → board vs AI (hard or easy at random) → end screen (Play again,
  Change deck, Main menu). Multiplayer → (skipped if already logged in) step 1 "Play online": two buttons
  **Create new account** / **Log in** (the user's design, 2026-11-21) → step 2 the form (Back/Esc → step 1) →
  **real Firebase accounts** → `lobby-demo.html` (shows the signed-in player's nickname/wins/losses; Sign out; a gate sends anyone
  not signed in back to the menu). Codex →
  `codex-demo.html`. How to play: "coming soon".
- **Demo pages** (standalone, fake data): `lobby-demo.html` (lobby, deck screen, live games + watch screen with both
  hands visible), `codex-demo.html`, `menu-demo.html` (old copy of the menu; the game's copy is the real one).
- **Firebase:** project `age-of-mythology`, config pasted (2026-11-21), `firebase-test.html` all green. Accounts
  (`net/accounts.js`) wired into the menu's Sign in and the lobby demo. The menu loads the Firebase code only when
  needed (dynamic `import()`), so the game still starts offline. `firebase/firestore.rules` IS published (a players
  delete was refused, 2026-11-21). Lobby games/leaderboard are still fake. Tested sign-up on the user's Live Server
  (`127.0.0.1:5500/game/index.html`): works. Claude's test accounts were deleted; their `players` docs (ClaudeTest,
  ClaudeTest2, ClaudeTest3) remain for the user to delete in the console, maybe also one `connectiontest…@aom.local` account.
  `menu-demo.html`'s Multiplayer now sends to `index.html` (its own Sign in was fake and confused the user).
- **Game Master** (2026-11-21, user's request; files `ui/game-master.js`, "gm" moves in `core/game.js`): an account
  with `role: "gm"` in `players/{uid}` (set only in the console; rules block players from writing it). Logged in
  once → `game.gm` → his next match marks his seat (`match.gm`), `view.seeAll` shows the opponent's hand face up.
  Panel (👑 GM button under Give up, or G): their hand (look), both decks in draw order (take into hand), any card of
  `cards.js` into hand, win/lose this round, get a life back, end the match (I win). Only on his turn; taking/adding
  doesn't end the turn; the AI never uses gm moves. User chose: cards go to the HAND; extras = any card, see both
  decks, match controls (not chosen: a GM badge). Online later: each client marks a seat as GM only after checking
  that player's role in Firestore. Tested: 23 engine checks + a real-browser match (2026-11-21).
- **Repository:** the user says the game will live in a DIFFERENT GitHub repository than the current one
  (`hamzaaahmad67-png/AGE-OF-Mythology`, branch `milestone-1`). Ask for its URL before any push.
- **Cards:** 22 in `cards.js` (2026-11-20 clean-up: most imageless placeholders deleted, all abilities kept).
  Placeholders left so every faction has 22 units: Camel Rider, Archer, Catapult, Ifrit, Roc, Desert Stranger,
  Ghoul Unveiled, both leaders. Factions' own cards: Mesopotamia 3 (Assyrians), Monsters 1 (Old Man), Arabs 0, Kurds 0.
- **Not built:** leader abilities in a match, music, How to play, real codex/lobby screens in `index.html`, online
  matches, leaderboard data, mobile layout (discussed: a second layout via media queries; not started).
- Tests are ad-hoc headless-Chrome pages in Claude's session scratchpad (not in the repo).

## Code map (game/js)
- `core/` = rules engine, no DOM, no `Math.random` (seeded `random.js`). `game.js` (newMatch, isAllowed,
  applyAction), `abilities.js` (ABILITIES, WISHES, powerOf, helpers), `cards.js`, `deck.js` (rules, starter decks),
  `ai.js`, `factions.js`, `create-card.js` (card checks at load), `random.js`, `deck-manager.js` (unused).
- `ui/` = screens: `match-flow.js` (runs a match), `board.js` (renderBoard), `play-card.js` (what glows/clicks),
  `animate.js`, `effects.js`, `ability-effects.js`, `deck-builder.js`, `main-menu.js`, `picker.js`, `card-view.js`,
  `wish.js`, `banner.js`, `end-screen.js`, `coin-toss.js`, `redraw.js`, `warning.js`, `audio.js`, `screens.js`.
- `net/` = online: `firebase-config.js`, `firebase.js`, `accounts.js`.
- `main.js` = entry; `index.html?hotseat|sandstorm|abilities` skip the menu; `?ai=easy|hard`; `?zones` shows zones.

## Conventions the user asked for (keep them)
- No commits/pushes unless asked. Don't edit `TODAY.md`. Don't uncomment or touch things the user is mid-way on.
- Learning style: short "✶ Insight" boxes, plain beginner words. The user prefers short answers and a recommendation.
- Build only what's asked now; when building, finish it (no TODO(human)) and document it here.
- Fake players in demos: fictional gamer tags (DuneWalker, NightRoc...), never real first names.
- Card pictures: 420×600 JPG (7:10), lowercase with `_`, in `game/assets/sm/`. Crop for the user when asked.
- Sign-in: nickname + password only, no email shown, any password length (hidden suffix). See multiplayer-plan.
- Online matches and spectating must use the same board as single player (the lobby's watch screen is a stand-in).

## Asset licensing (remind the user before anything is published)
| Source | Files |
|---|---|
| **Reference (Witcher 3 art, not ours)** | `assets/board/boardvd.jpg` (board in use; also lobby/deck-builder background), `assets/sm/lyria_rivia_*.jpg` (Swordsman uses one), `assets/sm/decoy.jpg` (= reference `special_decoy.jpg`), Gwent icons in `assets/icons/` (`card_ability_*`, `card_special_horn/scorch/mardroeme`, `card_weather_*`, `card_row_agile`, `deck_stats_*`), the faction ribbon bands (`faction-band-*.png`), the sound effects in `assets/audio/sounds/` |
| **Our own drawings (safe)** | `assets/factions/*.svg` (emblems), `assets/icons/rider.svg`, `water_of_life.svg`, `tablet_of_destinies.svg`, the menu (CSS only) |
| **Public domain** | `assets/sm/clear_weather.jpg` (Fromentin, "On the Nile", CC0) |
| **User-supplied, source unknown** | `assyrian_spearman/archer/horseman.jpg` (look like modern history-book paintings: probably copyrighted), `genie.jpg`, `old_man_of_the_sea.jpg` (old book illustrations: probably public domain), `majnoon.jpg` (signed digital art: probably copyrighted), `sandstorm.jpg`, `bad_wather.jpg`, `assets/board/board.jpg` |

## Open questions (ask the user when the topic comes up)
- Factions: each faction's idea and perk (`rules.md` §8), leaders' abilities (§9), their own cards.
- Majnoon (Lured Away): cap the lured unit's power (e.g. ≤5)? With one enemy unit it lures even an 8.
- Informant/Decoy had 3 copies and were the strongest cards (both deleted as placeholders; relevant if they return).
- Multiplayer open points: `multiplayer-plan.md`, "Still open".
- Music (a requirement) not started; Howler.js and a title font were suggested, not chosen yet.
