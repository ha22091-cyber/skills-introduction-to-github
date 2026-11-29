# Multiplayer plan (notes for Claude)

Written 2026-11-17 for future Claude sessions; the user won't read it. It records what was discussed and decided
about multiplayer, accounts, the lobby and the leaderboard. Read it before any multiplayer, Firebase, Vercel,
XAMPP/PHP/MySQL, sign-in or leaderboard work. Update it when a decision changes.
Status (2026-11-21, history; for now see "Online play (built 2026-11-22)" below): **the connection files exist; the config is not pasted in yet.** The user has made the Firebase
project. Built: `game/js/net/firebase-config.js` (firebaseConfig with PASTE_... placeholders: the user fills it in, or
sends it in the chat), `game/js/net/firebase.js` (initializeApp + `auth` + `db`, SDK 10.12.2 from gstatic, and
`configured`: false while placeholders remain), `game/firebase-test.html` (checks config, then Auth by making and
deleting a throwaway `connectiontest…@aom.local` account, then Firestore by writing/reading/deleting
`connectionTest/{id}`; explains each error: operation-not-allowed = Email/Password off, permission-denied = rules,
no database = create it). Also built 2026-11-21: `game/js/net/accounts.js` (signUp / signIn / signOut /
onPlayerChange / loadPlayer, AccountError with player-facing messages; nickname -> `<lowercase>@aom.local`, password +
`#aom-key` (never change); `players/{uid}` = { nickname, wins, losses, createdAt }; Auth's email uniqueness = nickname
uniqueness, so no `nicknames` collection), `firebase/firestore.rules` (players: public read; create own with
nickname matching the auth email and 0/0; update only wins/losses, +1 max; no delete; connectionTest for signed-in;
everything else closed), `firebase/README.md` (user guide: files, setup steps, data, no password reset).
Untested against a real project (no config yet). Not built yet: wiring the menu's Sign in to accounts.js, lobby data
(`matches`), the backend.js switch for XAMPP.
The menu's Sign in (index.html, js/ui/main-menu.js) still accepts anything without Firebase.

## Online play (built 2026-11-22, tested; rules file NOT yet published)
What exists now (the "Status" paragraph above and parts of "Lobby prototype" are history):
- `game/js/net/online.js`: the Firebase side. `hostGame`, `stillWaiting` (heartbeat), `cancelGame`, `joinGame`
  (transaction), `watchLobby` (status in waiting/playing), `topPlayers`, `rankOf` (count query), `here`/`gone`/
  `playersOnline`/`viewersOf` (presence), `loadMatch`, `watchMatch`, `gameMasters` (role read from players/{uid},
  never from the match), `sendMove`, `watchMoves`, `saveRounds`, `finishMatch`, `reportResult`. Transactions that two
  players can hit at once go through `retried()`: the emulator (and maybe production) answers PERMISSION_DENIED, not
  "retry", when the other write landed first (both redrawing at once), so it re-reads and retries up to 5 times.
- Data: `matches/{id}` { status waiting→playing→over, host/guest { uid, nickname, wins, deck }, players [hostUid,
  guestUid], seed, moveCount, rounds, winner "p1"|"p2"|"draw", createdAt, lastSeen, startedAt, lastMoveAt, endedAt,
  p1Reported, p2Reported }; `matches/{id}/moves/{n}` { n, seat, move, by, at } (doc id = String(n)); `presence/{uid}`
  { nickname, watching (match id or null), lastSeen }. Host = p1, guest = p2. Moves as a sub-collection, not an array.
- Rules (`firebase/firestore.rules`): matches readable by signed-in; create only as yourself (nickname must match the
  auth email), waiting, no guest, moveCount 0; delete = host while waiting; update = exactly one of join / host
  heartbeat / move (moveCount +1 AND existsAfter the move doc) / rounds / end (status over + winner + rounds) /
  own pXReported. Moves: create only by a player, own seat, n == moveCount, getAfter moveCount == n+1; never updated
  or deleted. Presence: own doc only, lastSeen == request.time. players rules unchanged.
- Match page: `index.html?match=<id>` → `main.js` → `ui/online-match.js startOnline` (sign-in check, load match, seat,
  GM flags, `watchMoves`) → `ui/match-flow.js startOnlineMatch(setup, pastMoves)` (past moves applied silently, so a
  reload resumes the match) and `receiveMove` for new ones. In online mode `doMove` SENDS (sendMove, one at a time:
  `sending` flag) and every move, own too, is applied from the log via a queue drained in `ready()`; `nextRound` stays
  local; drain waits while phase is roundEnd. p1 calls the coin, p2 sees `showCoinWait`; redraw is simultaneous with a
  "Waiting for X to redraw" strip (`#online-status`). Texts use `view.me` (not "p1"). End screen: only "Back to the
  lobby"; `onEnd` → finishMatch then reportResult (idempotent via pXReported). Host's screen saves rounds per round.
- Lobby (`ui/lobby.js` + `css/lobby.css`, a screen of `index.html` since 2026-11-27; it was `lobby-demo.html`): fake data removed (NAMES/LEADERS/timers/demo buttons). Lists follow `watchLobby`; waiting
  games hidden after 150 s without heartbeat, playing ones after 15 min without a move; your own stale waiting game
  is cancelled on load; leaving the lobby (Back, Sign out) or pagehide cancels hosting + deletes presence + stops the listeners (a "visit", `screens.md`). Opponent found → 3 s → match page (`index.html?match=<id>`; its end screen comes back with `?lobby`). Your own live
  match shows "Back in". Watch = real replay from the log (catch up silently, then one move per 1.3 s). Leaderboard =
  top 10 by wins + "···" + your rank (unless in top 10), refreshed every 60 s with your record and players online.
  Decks are kept in localStorage (`aom-lobby-decks`). Viewers per live game = count of presence.watching (only while
  the live list is shown).
- Reliability fixes 2026-11-25 (`multiplayer-fix-report.md`): `next()` try/catch + `whatNext()` frees the screen on a
  failed banner (no permanent `busy`); `askAgain()` reopens coin call / choice carousel / redraw when a send fails or is
  refused; `whatNext` has an online coin branch. **Sync check**: every sent move carries `sync: { at, state }` (`at` =
  moves of the log applied by the sender, `state` = `summaryOf(match)`, null at roundEnd because nextRound is local).
  Receivers keep `checks[n]` and warn once on mismatch; `withoutSync()` strips it before the engine. `online.sendMove`
  returns true/false (written). GM flags read failure now stops the match (was: silently false on one side = desync).
  `accounts.onPlayerChange` calls `back(null, error)` when the profile can't load. Not tested live on two computers yet.
  **Turn timer (user's decision 2026-11-25, answers open question 2):** no move for 3 min = loss; countdown in the
  status strip for the last 30 s; the waiting screen sends `{ type: "timeout", seat }` (engine: allowed only if
  `waitingFor(match)` has the other seat and not yours; sets `match.timedOut`, winner = claimer). Clock = local
  `lastMoveAt`, reset per drained move and on page load. Connection/presence tracking: user unsure, not built.
  The user tests with two windows on ONE PC: same-browser windows share the Firebase sign-in → `online-match.js` now
  stops with "Another account signed in" if the uid changes; tell them to use 2 browsers or a private window.
- Menu: Sign out in the top right (`#menu-account`, `main-menu.js showAccount/signOut`), only while signed in.
- Known limits (accepted for the course, tell the user if asked): seed cheating (open question 1); results are
  written by the players' own browsers; no "claim win" if the opponent leaves mid-match (open question 2: still
  open; reload resumes, Give up ends it); viewers see both hands (open question 6); a closed tab can leave a stale
  viewer count until the match ends. Read cost: every move updates the match doc, which every lobby viewer re-reads.
- HOW IT WAS TESTED (no Node on the user's PC, so in Claude's cloud session): Firebase emulators (firebase-tools,
  Firestore + Auth) with the rules file; `@firebase/rules-unit-testing` script (64 allow/deny checks, all pass);
  Playwright end-to-end with gstatic routed to the npm `firebase@10.12.2` CDN builds and `js/net/firebase.js` swapped
  for an emulator-connected copy (no product code changed for tests): sign up/sign out/log in through the menu, host,
  cancel, join, a full match moved by the AI through `doMove` on both screens, guest reloads mid-match, a third
  player watches; both screens' final `game.match` identical, result counted once, leaderboard updated (24 checks,
  3 runs green). Single player and hot-seat replayed to the end with no errors. Test scripts are not in the repo.
  Gotcha: Playwright `waitForFunction` with an async predicate resolves at once (a Promise is truthy): poll instead.
  The sign-in form can come back with an empty password if a script fills it within ~50 ms of opening (not a human).
- The user must publish `firebase/firestore.rules` in the console before online play works on the real project.

## Lobby prototype (2026-11-17)
(History: merged into `index.html` as `#lobby-screen` on 2026-11-27, see `screens.md`.) `game/lobby-demo.html`: a standalone page like `codex-demo.html`, not linked from the game; the user will ask later
to merge it into `index.html` as a screen. All data is made up (fake names, games, leaderboard; a timer adds/removes
games every few seconds; hosting "finds" an opponent after 7-12 s). It uses `css/style.css`, `css/factions.css`,
`starterDeck` from `core/deck.js` (deck sizes) and `playSound` from `ui/audio.js`.
What it shows, and the open questions it answers **provisionally** (not confirmed by the user):
- Top bar: Back, "Multiplayer" + players online, your name/record. Open games (middle): avatar, host, wins,
  **host's faction (pennant)**, deck size, waiting time, Join. Your own game pinned on top in gold while hosting.
  Leaderboard (right): **top 10**, then "···" and your rank, then your wins/losses/win rate.
- Bottom bar (black with gold lines, like the game's banners): **your deck** box, the big "Host a match" button,
  which turns into "Waiting for an opponent" + timer + Cancel. While hosting or joining, other Join buttons and
  the deck box are disabled. Keys: H host, Esc cancel.
- **Changing your deck (the user's design, 2026-11-17):** the whole deck box (pennant, name, "Change deck ›") is one
  button. It opens a separate **deck screen** (`#decks`), used **before** a match (decks never change during one):
  4 faction cards across the top (each faction = its own deck; "In use" marks the current one), then a full deck
  editor like the deck builder: "Collection" panel (click = add a copy), leader + numbers in the middle (click the
  leader = next leader; units/specials turn red when breaking a rule; checkDeck's problems in words), "Deck" panel
  (click = remove). Panel titles are just **"Collection" and "Deck"** (the user doesn't want "Arabs deck" there).
  Edits go into drafts; **"Save and back to the lobby"** is refused while checkDeck finds problems; Cancel throws
  the drafts away. Keys: ← → faction, Enter save, Esc cancel. Saving flashes the deck box and shows a message.
  History: v1 "Change" just cycled factions (rejected); v2 was a read-only deck view (rejected: "you should be able
  to add and remove cards"). When merging: reuse the real deck builder (`ui/deck-builder.js`) for this screen,
  with a "Save and back to the lobby" mode instead of "Start game", rather than keeping the demo's copy.
- "Opponent found!" banner: you VS them with both pennants, a 3-second countdown.
- **Watching (spectators), added 2026-11-18 at the user's request:** a "Watch a game" button at the bottom right
  (key W) switches the middle panel to **Live games** (players with pennants, round, rounds won, viewers, time,
  Watch). Watch opens `#watch`: names + leader + total + gems + deck count on the left, an 8-lane board in the
  middle (top hand, siege, ranged, close | gold line | close, ranged, siege, bottom hand), weather + a move list on
  the right; round and match banners. **The viewer sees BOTH hands face up** (the user's explicit wish). The live
  games are real engine matches played by the AI on both sides (`newMatch`/`applyAction`/`chooseMove`); a joined
  open game moves to the live list; unwatched games advance a few moves now and then and leave when over.
  For the real version: a viewer just subscribes to the match's move log and replays it like a player's screen.
- **Sign in demo (menu-demo.html), 2026-11-18:** Multiplayer opens a Sign in card (nickname, password; "Create an
  account" adds a second password field). Rules shown: nickname 3-16 of `A-Z a-z 0-9 _`, password not empty (any
  length, the user's rule), the two passwords match. No database: a valid entry goes to `lobby-demo.html?name=<nickname>`, which shows that name.
  It opens every time (not remembered), so the user can look at it again.
- Demo-only buttons (bottom right): show the empty list / live list again.
When merging: move its CSS to `css/lobby.css` and its script to `js/ui/lobby.js`, and replace the fake data with
the `net/` interface (`listOpenGames`, `hostGame`, `joinGame`, `topPlayers`...).

## User context that shapes this
- JS beginner; has never used PHP, MySQL, Firebase or Vercel. A database course comes later. Wants to **learn**,
  which is why they chose to build **two backends on purpose** (see below), not because one is needed.
- No Node.js and no Python on the PC. Don't plan anything that needs the Firebase CLI or npm.
- Prefers short answers, plain words, recommendations over surveys. Explain new tools briefly.
- Course project (IT Project Management), deadline mid/late December 2026. Small scale.

## Decided
| Topic | Decision |
|---|---|
| Two backends | **Now:** Vercel (static files) + Firebase (Auth + Firestore), for online testing. **Presentation:** XAMPP on the user's laptop, players join through a Wi-Fi access point (LAN, no internet needed). Both are built so the user learns both |
| Order | Firebase path first; XAMPP path later |
| Hosting | **Vercel** for the files (import the GitHub repo, Root Directory `game`, Framework "Other"). Not Firebase Hosting: its free tier is ~360 MB/day transfer, too little; and its CLI needs Node |
| Firebase SDK | Load as ES modules from Google's CDN (`https://www.gstatic.com/firebasejs/<pinned version>/...`). No install |
| Lobby visibility | **Every game is public.** No private games, no room codes needed (a code can still be shown) |
| Lobby layout | **One screen** (user's idea, agreed): open-games list in the middle (live), leaderboard panel on a side (top N + your rank), "Host a match" button and waiting state at the bottom. Mockup below |
| Scale | Online tests: up to ~30-40 players at once. Classroom: 5-20 devices. Both are well within free tiers / a laptop |
| When you sign in | **Only when the player clicks Multiplayer** (user, 2026-11-17; "this is the way I'm gonna configure the database"). Main menu → Multiplayer → a Sign in screen (nickname + password; Create account for a new nickname) → the lobby. Single player, the deck builder and the codex never ask for an account. Once signed in, stay signed in for the session (Firebase keeps the session by itself), so the second click on Multiplayer goes straight to the lobby. **Not built yet** (user: "don't do it now"); the menu demo's Multiplayer button still opens the lobby demo directly |
| Online board look | **Online matches (and watching) use the SAME board as single player** (user, 2026-11-18): `index.html`'s board, `css/board.css`, `ui/board.js renderBoard`, the same animations and banners. Only the move source changes (the other player instead of the AI). The lobby's watch screen (`#watch` in `#lobby-screen`) is a stand-in, NOT the design to keep. For viewers: a view option in `renderBoard` that shows the top player's hand face up too (today the opponent's hand is a face-down fan), and no Pass / Give up buttons |
| Leaderboard | **Not on the main menu** (removed 2026-11-17: it only opened the lobby, so it was a second door to the same room). It lives in the lobby |

## Still open (ask the user when the topic comes up)
1. **Cheating:** both clients know the seed, so the opponent's hand can be computed in DevTools. Proposed: accept as
   a known limitation for the course (a real fix needs an authoritative server: Cloud Functions/Blaze plan, or PHP).
2. **Disconnects:** proposed "Claim win" button after the opponent is inactive ~2 min (vs. a turn timer).
3. **Leaderboard source:** online wins only, or also wins vs AI? (`docs/screens.md` used to say single-player wins
   feed it.) Since sign-in now happens only at Multiplayer, single-player games have no account to count for:
   this points to **online wins only**. Confirm with the user.
4. Lobby leaderboard: top 5 or top 10? Show the host's faction in the open-games list? (proposed: yes)
5. Classroom access point: does it have internet? (Doesn't block anything: XAMPP works without it.)
6. **Viewers see both hands** (the user's wish, 2026-11-18). Risk: a player can watch their OWN match from a second
   account/window and see the opponent's hand. Options: accept it for the course (like the seed problem in 1), or
   viewers watch a few moves behind, or the hands show only to viewers after the match. Ask before the real build.

## The core design (both backends)
The engine (`game/js/core/`) needs **no changes**. It is deterministic: same seed + same two deck lists + same moves
in the same order = identical match on both clients (`random.js` mulberry32 on `match.seed`; card uids from
`match.nextUid`; `newMatch(players, seed)` takes the seed). So only **move objects** travel over the network.
This is deterministic lockstep / event sourcing. Reconnect = reload and replay the move list.

Rules the implementation must follow:
- **Apply moves only in the shared log's order, including your own moves** (don't apply locally first). Reason:
  in the redraw phase both players can move at the same time, and `redraw` / `seeCards` consume the shared random
  stream (`returnToDeck` uses `randomInt(match)`), so a different order on two clients = desync. Append moves with a
  transaction (Firestore) / an auto-increment index (MySQL) so concurrent moves get one fixed order.
- `giveUp` is also a logged move (allowed any time, from either seat).
- `nextRound` is **not** a player move (no seat). Each client applies it locally; before applying a logged move
  while `match.phase === "roundEnd"`, apply `nextRound` first.
- `doMove` in `ui/match-flow.js` currently **ignores moves while `game.busy`** (animations). Remote moves must be
  **queued** and applied when the screen is ready.
- Run `isAllowed` on every received move; a refusal means desync or cheating: show an error, don't crash.
- `Math.random` in `ui/match-flow.js` (AI level, opponent faction) is UI-only and fine; never use it in `core/`.
- The host creates the seed (`newSeed()`) and is `p1`; the joiner is `p2`. Each brings their own deck list (from the
  deck builder; validate with `checkDeck` on both clients). `view.me` = your own seat.
- Coin toss: p1 calls it (the engine already works this way).

### Code changes planned (UI side)
- `ui/match-flow.js`: replace `isAI(seat)` / `hotseat` with a controller per seat: `"local" | "ai" | "remote"`.
  Local moves are sent to the backend instead of applied; everything is applied from the log.
- New screens: Sign in, Lobby (one screen, see mockup), waiting state. `docs/screens.md` has the screen flow.
- New folder `game/js/net/` with one interface and two implementations:
  ```
  net/backend.js            one switch: "firebase" | "php"; re-exports the chosen implementation
  net/firebase-backend.js   Firebase Auth + Firestore
  net/php-backend.js        fetch() to PHP files on the XAMPP server (polling)
  ```
  Both export the same functions (draft): `signUp(nickname, password)`, `signIn(nickname, password)`, `signOut()`,
  `currentPlayer()`, `hostGame(deckList)`, `cancelGame(id)`, `listOpenGames(callback)` (returns an unsubscribe),
  `joinGame(id, deckList)`, `onMatch(id, callback)` (players, decks, seed, status), `sendMove(id, move)`,
  `onMoves(id, callback)` (the full ordered list each time; caller applies from its own index), `reportResult(id,
  winner)`, `topPlayers(n)`. The game only calls these; it never imports Firebase or uses fetch directly.
  The user knows Java: explain it as an interface with two implementations.

### Lobby mockup (agreed direction)
```
┌──────────────────────────────────────────────────────────────┐
│  ← Back                    MULTIPLAYER            You: name  │
├────────────────────────────────────────┬─────────────────────┤
│  OPEN GAMES (live)                     │  LEADERBOARD        │
│   host name · faction        [Join]    │   top N + your rank │
│   ...                                  │                     │
│  (empty: "No games yet. Host one!")    │                     │
├────────────────────────────────────────┴─────────────────────┤
│            [ HOST A MATCH ]  → becomes "Waiting... [Cancel]" │
└──────────────────────────────────────────────────────────────┘
```
Ghost games (host closed the tab): the waiting match refreshes a `lastSeen` time every ~60 s; the list hides games
older than ~2 min. Keep the refresh slow: every lobby viewer reads every change (Firestore read cost).

## Firebase path (now)
Setup is all in the web console (user does it; told on 2026-11-17, not confirmed done yet):
1. Create project (Analytics off). 2. Add a Web app (`</>`), no Firebase Hosting; the user sends Claude the
`firebaseConfig` block (not secret; security is in the rules). 3. Authentication: Email/Password on.
4. Firestore: create database, nearest location (can't change later), **test mode** (open for 30 days: replace with
real rules before it expires). 5. Vercel: sign in with GitHub, import the repo, Root Directory `game`.

Design notes:
- **Nickname + password** (a course requirement) on top of Email/Password auth: map the nickname to a made-up email
  like `<nickname>@aom.local`, and keep a `players/{uid}` doc `{ nickname, wins, losses }`; reserve nicknames with
  a `nicknames/{nickname}` doc in a transaction so they're unique.
  **The player never types or sees an email** (user, 2026-11-18: "only a nickname and a password, no email"). The
  made-up address exists only inside the code, because Firebase's Email/Password sign-in needs an email-shaped
  login. Lowercase the nickname for the address (DuneWalker and dunewalker = the same account), keep the original
  spelling in `players/{uid}.nickname`. Consequence: **no "Forgot password"** (there's no real mailbox); a forgotten
  password is reset by the user in the Firebase console (Authentication > Users). No sign-in screen field, error
  message or doc text shown to players may mention email. XAMPP needs no trick: `players.nickname` + `password_hash`.
- **Passwords: any length, only not empty** (user, 2026-11-18: "4 characters, numbers, whatever"). Firebase refuses
  passwords under 6 characters and that can't be turned off, so the code sends `password + <fixed suffix>` (the same
  suffix on sign-up and sign-in, e.g. `"#aom-key"`) and the player never sees it. Same idea as the made-up email.
  Short passwords are weak; accepted for a course project. XAMPP: no minimum, nothing to add.
- Data (draft): `matches/{id}`: `{ status: "waiting"|"playing"|"over", host: {uid, nickname, faction, deck},
  guest: {...}|null, seed, moves: [ ... ], winner, createdAt, lastSeen }`. One document per match, moves as an
  array appended in a transaction (a match is ~100 moves, far under the 1 MB doc limit). One listener per match.
- Security rules (to write before test mode expires): only the two players update a match; `moves` may only grow
  by one, and the new move's `seat` must be the writer's seat; players write only their own `players/{uid}`.
- Free tier (Spark), approximate: 50k reads/day, 20k writes/day. A heavy test day (~40 players) is ~10-20k reads,
  3-5k writes. Over the limit = the service stops until the next day; it never charges.
- Leaderboard writes from clients can be faked; acceptable for the course (mention as a known limitation).

## XAMPP path (later, for the classroom presentation)
- Only the user's laptop installs XAMPP (Apache + MySQL/MariaDB + PHP + phpMyAdmin). Players install nothing:
  they open `http://<laptop LAN IP>/` in a browser. The game folder goes in `C:\xampp\htdocs\`.
- No push from PHP: clients **poll** (`onMoves`/`listOpenGames` ask every ~1 s). 20 devices is trivial for Apache.
- Accounts: PHP `password_hash` / `password_verify` + sessions. Tables (draft): `players`, `matches`,
  `moves (match_id, n, move_json)` with a unique `(match_id, n)` so concurrent moves get one order.
- Classroom checklist (already told to the user): access point with client/AP isolation **off**; a phone hotspot
  only for ~10 devices; Windows Firewall: allow Apache on Private networks; check the laptop IP on the day
  (`ipconfig`), a QR code on a slide; rehearse at home; port 80 conflicts (Skype/IIS) → close them or use 8080.
  PWA install needs HTTPS, so it won't work on the LAN (fullscreen still works).
- VS Code extensions to suggest then: PHP Intelephense; a MySQL extension (Weijan Chen's "MySQL" or SQLTools).
  The user is new to SQL: start with phpMyAdmin.

## Before anything goes public (Vercel)
Remind the user which files are reference (Witcher 3) art: `assets/board/boardvd.jpg`, reference-sourced card
pictures in `assets/sm/` (e.g. `lyria_rivia_caldwell.jpg`), and the icons copied from the reference in
`assets/icons/` (ability/row/weather icons, `deck_stats_*`, `faction-band-*`). Ours/public domain: the faction
emblems (`assets/factions/`), `assets/icons/rider.svg`, `assets/sm/clear_weather.jpg` (Fromentin, CC0).

## Suggested build order
1. Firebase project + Vercel deploy (user, web only). 2. `net/` interface + Firebase backend: sign up / sign in
screen. 3. Lobby screen (host, live list, join). 4. Synced match (controllers in `match-flow.js`, move queue,
ordered log). 5. Disconnects / give up / end of match / `reportResult`. 6. Leaderboard. 7. Security rules.
8. Later: XAMPP backend (`php-backend.js` + PHP files + MySQL tables) behind the same interface.
Test online play with two browser windows (one normal, one private) signed in as two accounts.
