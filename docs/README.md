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
| `screens.md` | screens and UI systems: menu, deck builder, board, codex, lobby ("every screen in one page"), animations, card view, picker |
| `multiplayer-plan.md` | multiplayer, accounts, Firebase, lobby, leaderboard, Vercel, XAMPP: decisions + design + status |
| `multiplayer-fix-report.md` | **user-facing** report (2026-11-25): why online matches got stuck, what was fixed (busy freeze, lost coin/choice prompts, the **sync check** `sync: { at, state }` on every sent move), what's still open. Copy on the user's Desktop. `online-sync-issues.md` = Antigravity's earlier bug list (2026-11-24) |
| `code-audit.md` | full project code audit (2026-11-28): multiplayer & sync risks, Firestore security rules weaknesses, core engine edge cases, and UI/code-quality improvements (read-only list; no fixes applied) |
| `how-the-game-works.md` | plain-English architecture & algorithm guide (lockstep multiplayer, sequential move transactions, seeded RNG, AI simulation, animations) formatted for easy copy-paste into presentations |
| `history.md` | dated decisions, balance test results, what was tried and dropped |
| `icon-brief.md` | a brief the user pastes into the **Claude app** (which has Blender) to make the card icons: style, sizes, file names, Priority A (missing) and B (replace Witcher icons). When PNGs come back, wire them in `ui/card-factory.js` (ROW_ICONS, ABILITY_ICONS, SPECIAL_ICONS) |
| `../firebase/README.md` | **user-facing**: Firebase setup steps, data model, rules file |
| `../CLAUDE.md` | the project brief and the working agreement (how to help the user) |
| `../TODAY.md` | the user's session notes. **The user updates it; Claude doesn't** (2026-11-17). Some links in it point to docs deleted on 2026-11-21: ignore them |

Not docs but kept: `Multiplayer Guide 1 - Firebase and GitHub Pages.docx`, `Multiplayer Guide 2 - XAMPP over the
router (LAN).docx`: Word guides for the user (2026-11-18, not in git). Their content is covered by `multiplayer-plan.md`.

## Current state (2026-11-28)
- **New on 2026-11-28: the Fish and the Kulullû** (user's request, user's pictures). `fish` (Old Mesopotamia, close,
  power 2, `avenger`, count 1) → when it leaves the board (round end, Scorch, a wish's sacrifice; not a Decoy) the
  `kulullu` (close, power 8, count 0) takes its place and stays for the next round, like Gwent's Cow → Chort. The
  user asked to "check the internet" for a sea-guarding monster: the Kulullû, the Babylonian Fish-Man (one of
  Tiamat's eleven monsters in Enûma Eliš, later a guardian: its image on the gate of Marduk's chamber). Power 2 / 8,
  close row, count 1 and the faction were Claude's picks, NOT confirmed by the user. Stories in `lore.js`.
  **Codex: two-sided cards** (`screens.md`): a card with `summons` or `transformsInto` gets a ↻ button under its
  big picture (or F) that turns it over in 3D to its other side; a back side with count 0 (Kulullû, Ghoul Unveiled)
  isn't in the grid on its own anymore (Claude's choice: tell the user it's one line to undo).
- **New on 2026-11-27: no demo pages anymore** (user: "use index.html as the main thing... it's the final version").
  The codex and the multiplayer lobby are screens of `index.html` (`#codex-screen`: `js/ui/codex.js`,
  `css/codex.css`; `#lobby-screen`: `js/ui/lobby.js`, `css/lobby.css`), so fullscreen stays on. `menu-demo.html`,
  `lobby-demo.html`, `codex-demo.html` deleted. An online match still reloads the page (`?match=<id>`, back with
  `?lobby`). How it works and what was renamed: `screens.md`, "Every screen in one page". Below, older notes that
  say `codex-demo.html` / `lobby-demo.html` now mean those screens.
- **Hosting (2026-11-27):** GitHub Pages of `ha22091-cyber/AGE-OF-Mythology-test` (private repo, public site
  `ha22091-cyber.github.io/AGE-OF-Mythology-test/`, root `index.html` → `game/`). The user switched Pages from branch
  `demo` to `main` the same day; checked: the site serves `main` (`main` = `demo` = 7214d9a then, so it looked
  unchanged). This merge is NOT committed or pushed yet.
- **New on 2026-11-26: codex sound effects** (now `js/ui/codex.js`, comment block under its imports): hover a grid card
  → `card`, click a card → `explaining` (both already in the game), and three TRY-OUTS copied from the reference's
  `sfx/` the user is still deciding on: `menu_opening` (codex opens; replayed at the first click if the browser
  blocked it), `redraw` (another faction), `game_buy` (another tab/filter). **`redraw` is a yes (user, 2026-11-26)
  for the match's redraw window**: it plays when the window opens (`ui/redraw.js` `showRedraw`, only if it was
  hidden, so not after each swap). The user picks from the listening page
  `Desktop\Age of Mythology - Sound preview\sound-preview.html` (copies, outside the project). The codex music
  starts 2 s after the codex opens (`MUSIC_DELAY` in `js/ui/codex.js`, the user's wish). A "no" → delete the file from
  `assets/audio/sounds/`, its line in `SOUND_FILES` (`ui/audio.js`) and its `playSound` call in the codex.
  `playSound()` now returns a promise of true/false (did it really play).
- **New on 2026-11-24:** three Old Mesopotamia abilities on no card yet (`eye`, `scribe`, `gardens`: `cards-guide.md`),
  the codex's darker look with the palace-hall background and every card's story (`core/lore.js`, read only by
  `codex-demo.html`), music support (`ui/audio.js`: MUSIC lists are placeholders, the mp3 files don't exist yet),
  the ♫/speaker medallions on every page, the menu corner's Sign in, and `index.html?menu` for "Back to the menu"
  (all in `screens.md`). Review the same day: 240 AI-vs-AI engine matches, all replays identical, 14 checks of the
  new abilities, 2 matches through the real screen, a click on every codex card: all green. Found and fixed: the
  codex's Back had no click handler. Told the user: `old_man_of_the_sea` has no story in `lore.js`; the card
  `AssyrinSpearman` (user's own, 2026-11-09) is named "spearnabenfetry", which spills out of its card.
- **Playable:** `game/index.html` opens on the Title screen ("Click to start" → fullscreen) → Main menu → Single
  player / Deck builder → deck builder → Start game → board vs AI (hard or easy at random) → end screen (Play again,
  Change deck, Main menu). Multiplayer → (skipped if already logged in) step 1 "Play online": two buttons
  **Create new account** / **Log in** (the user's design, 2026-11-21) → step 2 the form (Back/Esc → step 1) →
  **real Firebase accounts** → the lobby screen (shows the signed-in player's nickname/wins/losses; Sign out; a gate
  sends anyone not signed in back to the menu). Codex → the codex screen. How to play: "coming soon".
- **Online play (2026-11-22, built and tested; rules NOT yet published by the user):** the lobby (then
  `lobby-demo.html`, a screen of `index.html` since 2026-11-27) is the REAL lobby: open games, live games + watch screen, players online, leaderboard, your record, all from
  Firestore via `net/online.js`. Host → others see it → Join → both go to `index.html?match=<id>` (the real board,
  `ui/online-match.js` + online mode in `ui/match-flow.js`). Result counted on `players/{uid}`. Menu has Sign out
  (top right, `#menu-account`). Details, data model and test method: `multiplayer-plan.md`, "Online play (built)".
- **Firebase:** project `age-of-mythology`, config pasted (2026-11-21), `firebase-test.html` all green. Accounts
  (`net/accounts.js`) wired into the menu's Sign in and the lobby. The menu loads the Firebase code only when
  needed (dynamic `import()`), so the game still starts offline. `firebase/firestore.rules` IS published (a players
  delete was refused, 2026-11-21); the 2026-11-22 version (matches, moves, presence) must be published again by the
  user. Tested sign-up on the user's Live Server
  (`127.0.0.1:5500/game/index.html`): works. Claude's test accounts were deleted; their `players` docs (ClaudeTest,
  ClaudeTest2, ClaudeTest3) remain for the user to delete in the console, maybe also one `connectiontest…@aom.local` account.
- **Game Master** (2026-11-21, user's request; files `ui/game-master.js`, "gm" moves in `core/game.js`): an account
  with `role: "gm"` in `players/{uid}` (set only in the console; rules block players from writing it). Logged in
  once → `game.gm` → his next match marks his seat (`match.gm`), `view.seeAll` shows the opponent's hand face up.
  Panel (👑 GM button under Give up, or G): their hand (look), both decks in draw order (take into hand), any card of
  `cards.js` into hand, win/lose this round, get a life back, end the match (I win). Only on his turn; taking/adding
  doesn't end the turn; the AI never uses gm moves. User chose: cards go to the HAND; extras = any card, see both
  decks, match controls (not chosen: a GM badge). Online later: each client marks a seat as GM only after checking
  that player's role in Firestore. Tested: 23 engine checks + a real-browser match (2026-11-21).
- **Repository:** the user says the game will live in a DIFFERENT GitHub repository than the current one
  (`hamzaaahmad67-png/AGE-OF-Mythology`, branch `milestone-1`). 2026-11-24: the user asked to push to
  `github.com/ha22091-cyber/AGE-OF-Mythology-test`, branch `milestone-1`. GitHub answered "Repository not found" to
  this PC's login (`hamzaaahmad67-png`). Fixed by a second remote `test` = `https://ha22091-cyber@github.com/...`
  (the username makes Git Credential Manager keep a separate `ha22091-cyber` login): `git push test online:milestone-1`
  worked (fast-forward 7df6f76..0d54e10). `origin` was changed by the user to `ha22091-cyber/skills-introduction-to-github`.
- **Cards:** 24 in `cards.js` (2026-11-20 clean-up: most imageless placeholders deleted, all abilities kept; Fish
  and Kulullû added 2026-11-28). Placeholders left so every faction has 22 units: Camel Rider, Archer, Catapult,
  Ifrit, Roc, Desert Stranger, Ghoul Unveiled, both leaders. Factions' own cards: Mesopotamia 4 + the Kulullû
  (Assyrians, Fish), Monsters 1 (Old Man), Arabs 0, Kurds 0. The Fish is NOT in the Mesopotamia starter deck
  (`FACTION_STARTER_CARDS`): the player adds it in the deck builder.
- **Not built:** leader abilities in a match, the music FILES (the code is ready: `ui/audio.js` MUSIC), How to play,
  an online match without a page reload (it reloads `index.html?match=<id>`, so fullscreen comes back at the first
  click), "claim win" when the opponent leaves mid-match, mobile layout (discussed: a second layout via media
  queries; not started).
- Tests are ad-hoc headless-Chrome pages in Claude's session scratchpad (not in the repo).

## Code map (game/js)
- `core/` = rules engine, no DOM, no `Math.random` (seeded `random.js`). `game.js` (newMatch, isAllowed,
  applyAction), `abilities.js` (ABILITIES, WISHES, powerOf, helpers), `cards.js`, `deck.js` (rules, starter decks),
  `ai.js`, `factions.js`, `create-card.js` (card checks at load), `random.js`, `deck-manager.js` (unused),
  `lore.js` (the cards' stories for the codex; data only, the engine doesn't read it).
- `ui/` = screens: `match-flow.js` (runs a match), `board.js` (renderBoard), `play-card.js` (what glows/clicks),
  `animate.js`, `effects.js`, `ability-effects.js`, `deck-builder.js`, `main-menu.js`, `picker.js`, `card-view.js`,
  `wish.js`, `banner.js`, `end-screen.js`, `coin-toss.js`, `redraw.js`, `warning.js`, `audio.js` (music + sounds),
  `sound-settings.js` (the ♫/speaker buttons), `screens.js`, `codex.js` (the codex screen), `lobby.js` (the
  multiplayer lobby screen: open/live games, leaderboard, deck screen, watch screen).
- `net/` = online: `firebase-config.js`, `firebase.js`, `accounts.js`, `online.js` (lobby, matches, moves, presence,
  leaderboard). `ui/online-match.js` connects a match page to it.
- `main.js` = entry; `index.html?match=<id>` plays an online match; `?lobby` opens the lobby (the match's end screen
  comes back with it); `?menu` opens the menu without "Click to start"; `?hotseat|sandstorm|abilities` skip the
  menu; `?ai=easy|hard`; `?zones` shows zones.
- `game/` has only two pages: `index.html` (the game) and `firebase-test.html` (a connection test).

## Conventions the user asked for (keep them)
- No commits/pushes unless asked. Don't edit `TODAY.md`. Don't uncomment or touch things the user is mid-way on.
- Learning style: short "✶ Insight" boxes, plain beginner words. The user prefers short answers and a recommendation.
- Build only what's asked now; when building, finish it (no TODO(human)) and document it here.
- **`index.html` is the game; no demo pages** (2026-11-27: "it's the final version", tweaks still expected, the
  codex most). A new screen = a `.screen` section in `index.html` + its own `css/` and `js/ui/` file
  (`screens.md`, "Every screen in one page"). Generic class names in a new screen's CSS: scope them.
- Fake players in demos: fictional gamer tags (DuneWalker, NightRoc...), never real first names.
- Card pictures: 420×600 JPG (7:10), lowercase with `_`, in `game/assets/sm/`. Crop for the user when asked.
- Sign-in: nickname + password only, no email shown, any password length (hidden suffix). See multiplayer-plan.
- Online matches and spectating must use the same board as single player (the lobby's watch screen is a stand-in).

## Asset licensing (remind the user before anything is published)
| Source | Files |
|---|---|
| **Reference (Witcher 3 art, not ours)** | `assets/board/boardvd.jpg` (board in use; also lobby/deck-builder background), `assets/sm/lyria_rivia_*.jpg` (Swordsman uses one), `assets/sm/decoy.jpg` (= reference `special_decoy.jpg`), Gwent icons in `assets/icons/` (`card_ability_*`, `card_special_horn/scorch/mardroeme`, `card_weather_*`, `card_row_agile`, `deck_stats_*`), the faction ribbon bands (`faction-band-*.png`), the sound effects in `assets/audio/sounds/` |
| **Our own drawings (safe)** | `assets/factions/*.svg` (emblems), `assets/icons/rider.svg`, `water_of_life.svg`, `tablet_of_destinies.svg`, the menu (CSS only), the speaker icon (SVG inside `ui/sound-settings.js`; the ♫ beside it is just a text character, the reference's idea) |
| **Our own render (safe)** | `assets/backgrounds/codex_palace_hall.jpg` (the Blender palace hall; Poly Haven CC0 textures, credit optional) |
| **Copyrighted music (try-out only, replace before publishing)** | `assets/audio/music/codex.mp3` ("Call of the Ancients", A Plague Tale: Requiem soundtrack; first 30 s + 5 s silence, made with ffmpeg 2026-11-24; original kept in the user's `Desktop\YouTube Audio`) |
| **Public domain** | `assets/sm/clear_weather.jpg` (Fromentin, "On the Nile", CC0) |
| **User-supplied, source unknown** | `fish.jpg` (2026-11-28, a photo-like carp, looks AI-made), `kulullu.jpg` (2026-11-28, fantasy digital art of an angler-fish man: probably copyrighted), `assyrian_spearman/archer/horseman.jpg` (look like modern history-book paintings: probably copyrighted), `genie.jpg`, `old_man_of_the_sea.jpg` (old book illustrations: probably public domain), `majnoon.jpg` (signed digital art: probably copyrighted), `sandstorm.jpg`, `bad_wather.jpg`, `assets/board/board.jpg` |

## Open questions (ask the user when the topic comes up)
- Factions: each faction's idea and perk (`rules.md` §8), leaders' abilities (§9), their own cards.
- Majnoon (Lured Away): cap the lured unit's power (e.g. ≤5)? With one enemy unit it lures even an 8.
- Informant/Decoy had 3 copies and were the strongest cards (both deleted as placeholders; relevant if they return).
- Multiplayer open points: `multiplayer-plan.md`, "Still open".
- Music: only the codex has a track so far (`codex.mp3`, a try-out); menu and faction files still missing. Howler.js and a title font were suggested, not chosen yet.
- Making a track game-ready (ffmpeg, on copies only): `ffmpeg -t <secs> -i in.mp3 -af "afade=t=in:d=1,afade=t=out:st=<secs-3>:d=3,loudnorm=I=-16:TP=-1.5,aresample=44100,apad=pad_dur=<gap>" -ar 44100 -ac 2 -b:a 192k out.mp3`. Put `-t` BEFORE `-i`, or the output is cut and the silence pad is lost.
