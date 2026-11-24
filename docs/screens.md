# Screens and flow

What the player sees, in order. Everything lives in ONE page (`game/index.html`). Each screen is a section
that is shown or hidden, so fullscreen and music never get interrupted by a page load.

## The full flow (final game)

```
[Loading] → [Title: "Click to start"] → [Main menu]
                                          ├─ Single player → Choose faction & deck → Board (vs AI) → End screen → Main menu
                                          ├─ Multiplayer   → Sign in (first time only) → Lobby (host / join, leaderboard) → Board (vs player) → End screen → Lobby
                                          ├─ Deck builder
                                          ├─ Codex
                                          └─ How to play
```
**Sign in only for Multiplayer** (the user's decision, 2026-11-17): the nickname + password screen comes when the
player clicks Multiplayer, not when the game opens. Everything else works without an account. Not built yet.
The **Leaderboard** is not on the main menu any more: it lives in the lobby.

| Screen | What's on it | Notes |
|---|---|---|
| Loading | Logo + progress bar | Lets the player in once the must-have files are loaded (see "Notes for later"). Can be the same screen as Title. |
| Sign in | Nickname, password, **Sign in**, **Create account** | Shown when Multiplayer is clicked and nobody is signed in yet. Checked by Firebase Authentication (an online accounts service), not by the GitHub repository. GitHub only stores code. Sign out goes in the lobby. |
| Title | **Click to start** | The click turns on fullscreen and starts the music. Browsers only allow both after a click. |
| Main menu | Single player, Multiplayer, Deck builder, Codex, How to play | Buttons that aren't built yet show "Coming soon". The first version (Single player, How to play, Codex) was the user's idea. |
| How to play | The rules, explained for players | Text comes from `docs/rules.md`. |
| Choose faction & deck | Faction list, deck picker | |
| Board | The match | 16:9 game frame (see CLAUDE.md, "Game feel"). |
| End screen | Win / lose, score, **Back to menu** | Single player wins feed the leaderboard. |
| Lobby | Create match / join match | Multiplayer only. |
| Deck builder, Codex, Leaderboard | | Required features, built after the demo. |

## Current state (2026-11-21): the menu is in the game
`index.html` now opens on the **Title screen and Main menu** (`#menu-screen`; `js/ui/main-menu.js`,
`css/menu.css`), moved in from `menu-demo.html`:
- "Click to start" → fullscreen → the game's name and the buttons.
- **Single player** and **Deck builder** → the deck builder screen (same page, fullscreen stays on). Its new
  "‹ Main menu" (top left) goes back. **Start game** → the board. The end screen has a new **Main menu** button.
- **Multiplayer** → Sign in (inside the menu screen) → `lobby-demo.html` (another page: fullscreen ends).
- **Codex** → `codex-demo.html` (another page). **How to play** → "coming soon".
- **Back from another page** (2026-11-24): the lobby's and the codex's "‹ Back to the menu" open `index.html?menu`,
  which skips "Click to start" (`openWithoutTitle` in `main-menu.js`); the first click turns fullscreen back on.
  Before, the lobby's opened the Title (looked broken to the user) and the codex's had no click handler at all.
- **Top right corner** (2026-11-24, user's request): ONE framed plate (`#menu-corner`, gems at both ends) with the
  ♫/speaker medallions, a gold line, then the account: "Signed in as X · Sign out", or **Sign in** when signed
  out. The corner's Sign in opens the same window as Multiplayer (kicker "Your account" instead of "Multiplayer");
  after it the window closes and you stay on the menu (`lobbyPage` = ""). The account part stays hidden until
  Firebase has answered (`known`), so a signed-in player never sees "Sign in" flash. So there are two ways to sign
  in: Multiplayer, or the corner.
- Every rule in `css/menu.css` starts with `#menu-screen` and its animations are called `menu-...`, so it can't
  change the board (the board has its own `.gem`). `?hotseat` / `?sandstorm` / `?abilities` still skip the menu.
- `menu-demo.html` stays as it was (a demo page); the game's copy is the one to change from now on.
- Still to merge later: the lobby and the codex as screens of `index.html` (then fullscreen never breaks).

## Demo pages (standalone, fake data)
| Page | What it shows |
|---|---|
| `game/menu-demo.html` | The old copy of the Title + Main menu (v2). **Superseded** by `#menu-screen` in `index.html` (2026-11-21); kept only as a demo. History of the design: `history.md` (2026-11-17) |
| `game/lobby-demo.html` | The lobby (open games, leaderboard, host/join), the deck screen before a match, and "Watch a game" (key W): live games and a viewer's screen with both hands face up (real engine matches, AI on both sides). Details: `multiplayer-plan.md` |
| `game/codex-demo.html` | The codex layout |

## UI systems (how the screens work)
**Screens.** One page; `showScreen(id)` (`ui/screens.js`) shows one `.screen` section and hides the rest. Overlays
(coin toss, redraw, wish, end screen, banner, picker, warning) are not `.screen`s: they sit on top.

**Deck builder** (`#deck-builder-screen`, `ui/deck-builder.js`, `css/deck-builder.css`). 3-column grid: collection |
faction (pennant, name, perk, Change Faction) + leader + 4 stats + Start game | deck. "‹ Main menu" top left.
- Each **faction has its own deck** (`decks[faction]`), starting from `starterDeck(faction)` = `STARTER_DECK` +
  `FACTION_STARTER_CARDS`. Kept while the page is open; not saved across reloads (comes with accounts).
- A card's `count` = copies one deck may hold. Collection shows copies left; a card with none left is hidden.
- Start game runs `checkDeck`; problems show in the in-game warning box (`ui/warning.js`), never `alert()` (alert
  leaves fullscreen). The engine checks again before the match.
- Sounds: hover `card`, add `menu_buy`, remove `discard`, picker opens `explaining`.

**Picker** (`ui/picker.js`): a carousel (5 places, middle big). Used to choose (faction, leader, Resurrection's
card) and to look (the card view: right-click any card; ← → / wheel / Esc).

**Board** (`#board-screen`, `ui/board.js` renderBoard, positions in `css/board.css` on the picture `boardvd.jpg`).
`?zones` outlines every zone. Opponent's hand = a fan of card backs (each carries its uid).

**Animations** (`ui/animate.js`): FLIP (remember positions → redraw → fly). Cards turn over in flight, long flights
lift and flash on landing; `MOVE_MS` 500. Numbers change when the card lands (`ui/effects.js`, with a `late` list so
a number can wait for its effect). Gems break on a lost life. Ability effects (`ui/ability-effects.js`): compare the
match before/after a move (`takeAbilityLook` → `readAbilityEffects` → `playAbilityEffects`); Possessed (shadow,
wisps, violet marks) and the Old Man (token `rider.svg`, squeeze, tumble off) are animated; other abilities aren't
yet (ideas: Avenger rising from flames, Scorch flames, Clear Weather fading, transformation flash).
While a weather card is held up, the rows it will hit pulse orange (Clear Weather: sky blue).

**Banners** (`ui/banner.js`): black strip with gold lines, plain fade (faction-colored banners were removed
2026-11-15 at the user's request).

**Faction looks** (`css/factions.css`): `data-faction="x"` sets `--f-main/--f-dark/--f-light`, the emblem (our SVGs in
`assets/factions/`), the pennant, card backs and the card ribbon band. Old Mesopotamia lapis, Arabs emerald,
Monsters red, Kurds orange gold, neutral grey.

**Cards** (`ui/card-factory.js` createCardElement, `css/card.css`): 85×122 design px on the board (7:10), `.big`
280×400; ribbon with power, row icon, ability icon; specials show one icon top-left, no ribbon; the Decoy no icons.
Icon tables: `ABILITY_ICONS`, `SPECIAL_ICONS`, `ABILITY_PLACEHOLDERS` (emoji while there's no icon).

**Mobile** (discussed 2026-11-18, not built): a second layout via media queries (shape/size), `--px` redefined for a
4:3 frame, touch via `@media (pointer: coarse)` (tap to pick, long-press for the card view); iPhone Safari has no
Fullscreen API (needs "Add to Home Screen"). Open: where the hand goes, upright vs sideways.
## Notes for later

### Smart loading screen (user's idea, 2026-10-22): build after the game loop, once images and sounds are chosen
- Keep a list of the game's files. Download them in advance and count them to drive a progress bar.
- **Tier 1, must-have** (board, menu, the demo deck's cards, maybe menu music): when these are loaded, "Click to start" becomes clickable.
- **Tier 2, can wait** (codex pictures, other factions' cards, extra music): keeps loading in the background while the player is in the menus.
- Safety: a broken or missing file counts as "done", and after ~10 seconds the player is let in anyway.
- Merge it with the Title screen: the progress bar fills, then "Click to start" lights up. That click also unlocks fullscreen and sound.
- Biggest speed win: small image files (compress card pictures to ~40 KB each).
- How the reference does it: a "Loading..." text until `window.onload`, then a start button. No progress bar, and card pictures aren't preloaded, so they pop in.
- Open question: what exactly counts as tier 1?

## Answered
- ~~Keep a "Play as guest" button on the Sign in screen?~~ Not needed any more: since sign-in only happens at
  Multiplayer, single player always works without an account (and without the internet).

**Music and sound buttons** (2026-11-24, user's request; `ui/sound-settings.js`, `css/sound.css`). Two buttons:
♫ = music on/off, a speaker = sound effects on/off (also the M key for music). The ♫ is the reference's own icon
(its `#toggle-music` is the text character ♫ in goldenrod, faded to 20% when off; the reference has no sound-effects
button, so the speaker is our own SVG drawn to match). The user asked for the reference's icons, then said the
icons were fine but the way they were shown was "lazy": so each sits on a MEDALLION (dark bronze disc, gold rim,
thin outer ring, a gem between the two); off = dimmed with a red slash. NOT a floating corner button any more: the
first version (a ⚙ in the bottom-left corner with a volume panel, z-index 95) sat over every overlay and the user
found it out of place. Now each page puts an empty `<div class="sound-toggles">` where it fits its layout and
`setupSoundSettings()` fills them all and keeps them in sync: menu (in `#menu-corner`), deck builder (top right,
across from "‹ Main menu"), board (`#board-sound` zone under your leader, like the reference's ♫ by its Pass
button), lobby (top bar, left of your name), codex (top bar, after the tabs). Size: `--sound-size` on the box.
Choices are saved in localStorage (`aom-audio`, `ui/audio.js`); the volume sliders were dropped (defaults kept).
The codex now plays the menu music too, like the lobby.
