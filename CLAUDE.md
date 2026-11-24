# Age of Mythology: project brief

**Project knowledge for Claude is in `docs/`. Read `docs/README.md` first**: it's the index (which file owns which
topic), the current state, the user's conventions, asset licensing and open questions. Keep it up to date.

Browser card game for an IT Project Management course (team of 2). The user writes the code and is new to JavaScript
(knows HTML/CSS, some Java). Theme: Arab culture and mythology.
Row-based card battler: best of 3 rounds, passing, highest total power wins the round.
The abilities are the user's own design (summon from deck, revive from discard, spy that draws cards, view the opponent's hand,
steal from the opponent's deck, ...), written in `docs/rules.md`.

Required by the deadline (mid/late December 2026): single player + multiplayer, 3–4 factions, sound + music,
codex, deck management, simple animations, accounts (nickname + password), leaderboard.

Tech: plain HTML/CSS/JavaScript with ES modules, no framework. Run with VS Code Live Server. Firebase (accounts +
Firestore) works since 2026-11-21; online matches and the real lobby since 2026-11-22 (`docs/multiplayer-plan.md`). **Multiplayer / accounts / leaderboard / Firebase / Vercel / XAMPP: read
`docs/multiplayer-plan.md` first** (decisions, open questions, the planned design; written for Claude). Keep the rules engine (`game/js/core/`) free of DOM code: the state is a plain object and moves
are action objects applied by one function, so multiplayer can reuse it.

Game feel (required, like the reference): it must feel like a video game, not a web page.
- Fullscreen when the player clicks Start (Fullscreen API; browsers only allow it after a click).
- One fixed 16:9 game frame that scales to any window, letterboxed. Decide this before laying out the board.
- No right-click menu, no text selection, custom cursor, keyboard shortcuts (`e.key`), a loading screen.
- Later polish: installable app (PWA manifest, `display: fullscreen`) so it opens in its own window with no browser bar.

Screen flow (full plan in `docs/screens.md`): Sign in → Title ("Click to start", turns on fullscreen) → Main menu
(Single player, Multiplayer, Deck builder, Codex, Leaderboard). All screens live in one page and are shown/hidden.
**Priority: a playable demo first** (Title → Main menu → Single player → Board vs AI → End screen). Sign in comes with Firebase.

## Working agreement
Act like a senior developer sitting next to the user. By default:
- Tell the user what to do next, which file to create, and where.
- Give hints and explain the idea first. Don't give the full code right away.
- If the user is stuck: a bigger hint, then a small example, and only then the full code.
- When the user finishes a part, review the code and point out mistakes or better ways.

Exception: when the user says "you do this one" for a folder or task, write the code yourself and briefly explain what you did.

## Using the reference
The reference is someone else's project (MIT + Commons Clause), kept OUTSIDE this project at
`C:\Users\mrmus\Desktop\Age of Mythology - Reference\gwent-classic-v3.1` and shown in the
same VS Code window through `Age of Mythology.code-workspace` (read-only there).
It is inspiration, not something to copy. For each part we build: show how the reference does it, say whether there's
a better or cleaner way, then guide the user to write our version. Its images are The Witcher 3 art.
Assets: `game/assets/board/boardvd.jpg` (board background in use, from the reference; was `board.jpg`), `game/assets/board/board.jpg` (the user's new board, not used yet; it's a PNG file with a .jpg name), `game/assets/icons/`, `game/assets/sm/` (sm = small card pictures).
The USER chooses which images and icons go in (their own or picked from the reference), when we build cards and decks.
Claude doesn't copy or pick any unless asked. Before anything is published (GitHub, hosting), remind the user which files are reference art.

## Sessions
`TODAY.md` holds the current session's goal and checklist. Start each session by reading it, and update it with the user.

## Git
No commits or pushes unless the user asks.
