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
`css/menu.css`), moved in from `menu-demo.html` (deleted 2026-11-27):
- "Click to start" → fullscreen → the game's name and the buttons.
- **Single player** and **Deck builder** → the deck builder screen (same page, fullscreen stays on). Its new
  "‹ Main menu" (top left) goes back. **Start game** → the board. The end screen has a new **Main menu** button.
- **Multiplayer** → Sign in (inside the menu screen) → the lobby screen. **Codex** → the codex screen. **How to
  play** → "coming soon". (Since 2026-11-27 both are screens of `index.html`: see "Every screen in one page" below.)
- `index.html?menu` (and `?lobby`) skips "Click to start" (`openWithoutTitle` in `main-menu.js`); the first click
  turns fullscreen back on (`fullscreenAtFirstClick`, also used by `?match`).
- **Top right corner** (2026-11-24, user's request): ONE framed plate (`#menu-corner`, gems at both ends) with the
  ♫/speaker medallions, a gold line, then the account: "Signed in as X · Sign out", or **Sign in** when signed
  out. The corner's Sign in opens the same window as Multiplayer (kicker "Your account" instead of "Multiplayer");
  after it the window closes and you stay on the menu (`toLobby` = false). The account part stays hidden until
  Firebase has answered (`known`), so a signed-in player never sees "Sign in" flash. So there are two ways to sign
  in: Multiplayer, or the corner.
- Every rule in `css/menu.css` starts with `#menu-screen` and its animations are called `menu-...`, so it can't
  change the board (the board has its own `.gem`). `?hotseat` / `?sandstorm` / `?abilities` still skip the menu.
## Every screen in one page (2026-11-27, user: "index.html is the main thing, no demos anymore")
The user's rule from now on: **`index.html` is the game; there are no demo pages.** New screens go into
`index.html` as `<section class="screen">` with their own `css/x.css` and `js/ui/x.js`. The three demo pages
(`menu-demo.html`, `lobby-demo.html`, `codex-demo.html`) were deleted; git history has them.
| Screen | Files | Opened by |
|---|---|---|
| `#codex-screen` | `css/codex.css`, `js/ui/codex.js` (`setupCodex(back)`, `openCodex()`) | menu's Codex |
| `#lobby-screen` | `css/lobby.css`, `js/ui/lobby.js` (`setupLobby(back)`, `openLobby()`) | menu's Multiplayer (after Sign in), `index.html?lobby` |

How it fits together:
- **Opening:** `main-menu.js` has `OPENERS` (screen id → its open function); any other screen is just `showScreen`.
  `main.js` passes `showMenu` into `setupCodex` / `setupLobby` as their Back (no import cycle menu ↔ codex/lobby).
- **The lobby has three VIEWS** inside `#lobby-screen` (`.lobby-view`, not `.screen`, or `showScreen` would hide
  them): `#lobby`, `#decks` (the deck screen), `#watch` (the watch screen). Its script toggles them as before.
- **A lobby VISIT** (`visit` in `lobby.js`): `openLobby()` starts the sign-in gate, `watchLobby`, presence and the
  refresh timers; leaving (Back, the gate's Back, Sign out) cancels a waiting game, stops the watch, unsubscribes
  everything, clears the timers, says `gone()`, and empties the lists. Before, closing the page did that. Late
  answers check `visit !== v`. `pagehide` still cancels/says gone if the tab closes while in the lobby.
- **Online match:** still a reload: the lobby goes to `index.html?match=<id>`, the end screen's "Back to the lobby" to
  `index.html?lobby` (`LOBBY_PAGE` in `online-match.js`). The first click in the match turns fullscreen on again.
- **CSS scoping:** the lobby's CSS uses generic names (`.avatar`, `.faction`, `.tag`, `.lane`...), so all of
  `lobby.css` sits inside `#lobby-screen { ... }` (native CSS nesting); its `@keyframes` are outside (not allowed
  inside). Nesting adds an id's weight to every rule, so the one rule meant to be weak (`:where(...) button
  { font: inherit }`) is outside the block too: inside, it shrank the ♫ button. `codex.css` needs no wrapper (every
  rule starts with `#codex` or `.codex-`). Renamed on the move: lobby ids `me-avatar/me-name/me-record` →
  `lobby-me-*` (the board has `me-avatar`/`me-name`), `toast` → `lobby-toast`, `sign-out` → `lobby-sign-out`;
  classes `.deck` → `.deck-size` (the board's `.deck::before` draws a card back) and the leaderboard's `.leader` →
  `.leader-row` (leader CARDS have class `leader`: on the old page the leaderboard row's grid/padding leaked onto
  the leader cards of the deck and watch screens; fixed by the rename).
- **Keys:** the codex's and lobby's keydown handlers run only while their screen shows, and skip
  `event.defaultPrevented` (the card view, `picker.js`, marks the keys it uses: ← → in the card view no longer
  change the codex's faction). Right-click on any card in the codex/lobby now opens the card view (it's global).
- **Sounds/music:** the pages used to call `setupSoundSettings()` themselves; now only `main.js` does (twice would
  toggle twice per click). Lobby music = the menu's (`SCREEN_MUSIC["lobby-screen"]`). The codex calls
  `stopMusic()` (new in `audio.js`) and starts "codex" after `MUSIC_DELAY` (cancelled if you leave first). The
  "play `menu_opening` again at the first click" trick is gone: the codex always opens from a click now.
- **Tested 2026-11-27** (muted headless Chrome, fake `net/` modules): the whole flow with no errors; computed styles
  of ~1,150 elements old page vs new screen in 12 states identical except the two renames above and the removed
  "Layout demo." label; leaving the lobby leaves 0 database listeners.
- The codex still shows its SAMPLE cards (marked "sample"; list in `codex.js`) and placeholder texts.

## Codex: two-sided cards (2026-11-28, user's request)
A card that becomes another card has that card on its BACK: an Avenger's `summons` (Fish → Kulullû) or a
Shapeshifter's `transformsInto` (Desert Stranger → Ghoul Unveiled). In the right panel, a ↻ button hangs from the
big card's bottom edge ("↻ What takes its place" / "↻ Its true form", then "↺ Back to Fish"); it or the **F** key
turns the card over.
- **How** (`js/ui/codex.js` `flipCard`, `flip`, `aboutCard`; `css/codex.css` `.codex-flip`): both sides are real
  cards (`createCardElement`) back to back in `.codex-flip-inner` (`transform-style: preserve-3d`, each side
  `backface-visibility: hidden`, the back one pre-turned `rotateY(180deg)`); the `flipped` class turns the box
  `rotateY(180deg)` in 0.8 s. The text under it is rebuilt for the side showing (fades in), with "How it comes" on
  the back and "None: only Fish brings it into a match" as its collection line. The panel scrolls back to the top
  so the turn is seen. Sound: `card`. The button glows slowly until used.
- **Remembered** while the same card stays chosen (`flippedId`; switching tabs keeps it); another card starts on
  its front. F does nothing on other cards, on the Abilities/Story tabs, or while the card view is open.
- **Grid:** a back side nobody owns (count 0) is left out of the grid and the faction's numbers (`onlyABackSide`):
  you meet it by flipping. A back side that is also a normal card (count > 0) would still show. To show them all
  again: drop `&& !onlyABackSide(ALL[id])` in `cardsOf`.
- Tested (muted headless Chrome): flip by button and F, mid-turn screenshot, tab switch, other card, card view
  open, the neutral Desert Stranger; no errors.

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
