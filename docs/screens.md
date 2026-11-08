# Screens and flow

What the player sees, in order. Everything lives in ONE page (`game/index.html`). Each screen is a section
that is shown or hidden, so fullscreen and music never get interrupted by a page load.

## The full flow (final game)

```
[Loading] → [Sign in] → [Title: "Click to start"] → [Main menu]
                                                      ├─ Single player → Choose faction & deck → Board (vs AI) → End screen → Main menu
                                                      ├─ Multiplayer   → Lobby (create / join)  → Board (vs player) → End screen → Main menu
                                                      ├─ Deck builder
                                                      ├─ How to play
                                                      ├─ Codex
                                                      ├─ Leaderboard
                                                      └─ Sign out → Sign in
```

| Screen | What's on it | Notes |
|---|---|---|
| Loading | Logo + progress bar | Lets the player in once the must-have files are loaded (see "Notes for later"). Can be the same screen as Title. |
| Sign in | Nickname, password, **Sign in**, **Create account** | Checked by Firebase Authentication (an online accounts service), not by the GitHub repository. GitHub only stores code. |
| Title | Game name, **Start** button | The Start click turns on fullscreen and starts the music. Browsers only allow both after a click. |
| Main menu | Single player, Multiplayer, Deck builder, How to play, Codex, Leaderboard, Sign out | Buttons that aren't built yet show "Coming soon". The first version (Single player, How to play, Codex) was the user's idea. |
| How to play | The rules, explained for players | Text comes from `docs/rules.md`. |
| Choose faction & deck | Faction list, deck picker | |
| Board | The match | 16:9 game frame (see CLAUDE.md, "Game feel"). |
| End screen | Win / lose, score, **Back to menu** | Single player wins feed the leaderboard. |
| Lobby | Create match / join match | Multiplayer only. |
| Deck builder, Codex, Leaderboard | | Required features, built after the demo. |

## Current state (2026-11-04)

Still no Title or Main menu. `index.html` opens straight on the **deck builder** (`docs/deck-builder.md`); its
**Start game** button starts a match and switches to the board; the end screen's **Change deck** comes back to it.
The old links at the top of the page (how to play, codex) are gone: the mode screen (Title → Main menu) will
replace them. `index.html?hotseat` / `?sandstorm` skip the deck
builder entirely, for fast testing. The screen system itself (`js/ui/screens.js`, `showScreen(id)`) is built and
already used by these two screens, so adding Title and Main menu later is just adding more `.screen` sections -
nothing about the deck builder or the board needs to change for that.

## Demo first (playable version)

The first goal is a playable demo. The rest of the flow is added around it later.

```
[Title: "Click to start"] → [Main menu] → Single player → [Board vs AI] → [End screen] → back to Main menu
```

- The game opens straight on the Title screen. **Sign in is skipped** until accounts exist (Firebase, week 6).
  It's then inserted in front of the Title screen, and nothing else has to change.
- Main menu: only **Single player** works. The other buttons are visible but say "Coming soon",
  so the demo already looks like the final game.
- One fixed faction/deck for the demo, so the faction & deck screen can wait.

## Build order

1. Today: skeleton + `docs/rules.md`
2. Screen system: one page, a way to switch screens, the 16:9 frame, the Title screen (fullscreen on Start), the Main menu with placeholder buttons
3. Board + rules engine: playable match (hot-seat first, then vs a simple AI) → **demo done**
4. Abilities, factions, sound/music, animations, codex, deck builder
5. Firebase: **sign in**, leaderboard, multiplayer lobby + matches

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

## Open question
- Keep a **"Play as guest"** button on the Sign in screen in the final game? (Single player only, no leaderboard.)
  Recommended: yes. It's a safety net if the internet or Firebase fails during the course demo.
