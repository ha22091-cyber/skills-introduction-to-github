# Code Audit: Bugs, Multiplayer Risks, and Improvements

Audited on **2026-11-28**. Read-only scan across `game/js/core/`, `game/js/net/`, `game/js/ui/`, `firebase/firestore.rules`, and `game/index.html` (no fixes applied yet).

---

## 1. Multiplayer & Online Sync Risks (Highest Priority)

### 1.1 Lobby still ignores cross-tab account changes
- **Where:** [lobby.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/lobby.js#L1138-L1152) and [online-match.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/online-match.js#L31-L55)
- **What happens:** In `lobby.js`, `if (v.live) return;` still drops all subsequent `onPlayerChange` callbacks (carried over from the old `lobby-demo.html` bug noted in [bug-report.md](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/docs/bug-report.md)). If another tab signs into a different account while the lobby is open, `ME.uid` stays stale, and opening `?match=<id>` assigns the wrong seat (or both tabs get the same seat and deadlock).
- **Improvement:** Compare the newly signed-in `player.uid` against `ME.uid` in `lobby.js`, and store the seat/uid in `sessionStorage` when leaving for a match so `online-match.js` verifies it on load.

### 1.2 No code/card version check between online players
- **Where:** [online.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/net/online.js#L71-L115) and [online-match.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/online-match.js#L47-L108)
- **What happens:** Lockstep replay requires both clients to have identical `cards.js`, `abilities.js`, `game.js`, and `deck.js`. Currently `hostGame` and `joinGame` store no `version` field. If one player has a cached browser tab or older deploy, the match still starts and only fails later via `checkSync()` or a `newMatch()` error.
- **Improvement:** Add a `GAME_VERSION` constant (checked in `joinGame` and `online-match.js`) so mismatched versions show a clear "reload with Ctrl+F5" message before starting.

### 1.3 `online-match.js` does not listen to the match document (`watchMatch`)
- **Where:** [online-match.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/online-match.js#L91-L108) and [online.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/net/online.js#L172-L203)
- **What happens:** During a match, the client subscribes only to `watchMoves`, never `watchMatch`. If `matches/{id}.status` changes to `"over"` on the database without a corresponding ending move in `moves/{n}`, `sendMove` (`online.js:197`) silently returns `false`, and `match-flow.js:219` clears `sending = false` with no feedback to the player.
- **Improvement:** Also watch `matches/{id}` in `online-match.js` (or surface a warning when `sendMove` returns `false` while `game.match.phase !== "matchEnd"`).

### 1.4 Turn timer (`lastMoveAt`) is local-only and resets on reload
- **Where:** [match-flow.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/match-flow.js#L74-L79), [startOnlineMatch](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/match-flow.js#L170), and [tick](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/match-flow.js#L285-L298)
- **What happens:** `lastMoveAt = Date.now()` is initialized locally when the page loads and reset locally per drained move. If Player A is down to 15 seconds left and reloads the page, Player A's clock resets to 3:00 while Player B's clock hits 0 and claims a `{ type: "timeout" }` win 15 seconds later.
- **Improvement:** Sync the countdown from Firestore's `matches/{id}.lastMoveAt` server timestamp (passed from `online-match.js`) instead of local `Date.now()` on page load.

### 1.5 `summaryOf()` sync check misses power modifiers and board tokens
- **Where:** [match-flow.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/match-flow.js#L241-L248)
- **What happens:** `summaryOf` sums `card.power` (the static base power) rather than `powerOf(match, card, seat)`, and does not include `boost`, `ridesOn`, `horns`, or `seenCards.length`. A desync in abilities like `possess`, `burden`, `eye`, `pack`, `bond`, or `reveal` will not be flagged by `checkSync()`.
- **Improvement:** Include `powerOf` row totals (or `rowScore`), horn flags, and `seenCards.length` in `summaryOf`.

### 1.6 `giveUp` can race `sending` while another move is in flight
- **Where:** [match-flow.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/match-flow.js#L208-L220)
- **What happens:** `giveUp` bypasses the `sending` guard (`action.type !== "giveUp"`) and sets `sending = true` while an earlier move may still be in flight. When the earlier move comes back via `drain()`, `sending` is cleared before `giveUp` arrives back from Firestore, briefly allowing another click.
- **Improvement:** Track `pendingSendCount` (or store the uid/sequence of the pending move) instead of a single boolean `sending`.

### 1.7 High Firestore read volume from `watchLobby`
- **Where:** [online.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/net/online.js#L119-L125) and [lobby.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/lobby.js#L211-L254)
- **What happens:** `watchLobby` listens to `where("status", "in", ["waiting", "playing"])`. Because `sendMove` updates `moveCount` and `lastMoveAt` on `matches/{id}` on **every single move**, every active match pushes a full document update to **every player sitting in the lobby**. Additionally, `countViewers()` runs one `getCountFromServer` query per live match every 60 seconds when the Live Games tab is open.
- **Improvement:** Keep `lastMoveAt` / `moveCount` only on a sub-doc or separate open/live queries if Spark quota (50k reads/day) gets tight during class testing.

---

## 2. Firestore Security Rules Weaknesses

### 2.1 Either player can prematurely end a live match
- **Where:** [firestore.rules](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/firebase/firestore.rules#L146-L154)
- **What happens:** `theEnd()` allows either player in `players` to update `status` to `"over"` and set `winner` to `"p1" | "p2" | "draw"` at any point while `status == "playing"`, without checking whether any moves ended the match.
- **Improvement:** Accepted for a course demo without Cloud Functions, but worth documenting alongside seed cheating; at minimum, combine with `online-match.js` watching `matches/{id}` so tampered/ended states are surfaced clearly.

### 2.2 Either player can overwrite `rounds` arbitrarily
- **Where:** [firestore.rules](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/firebase/firestore.rules#L137-L144)
- **What happens:** `roundScores()` checks only `isPlayer()`, `rounds is list`, and `size() <= 10`. The guest can overwrite `rounds` too (even though only the host writes it in client code), and elements aren't validated.
- **Improvement:** Restrict `roundScores()` to `request.auth.uid == resource.data.host.uid` and `size() <= 3`.

### 2.3 `players/{uid}` allows incrementing both `wins` and `losses` at once
- **Where:** [firestore.rules](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/firebase/firestore.rules#L40-L46)
- **What happens:** Both `wins` and `losses` can be incremented by `+1` in the same update, without tying the update to an ended match (`pXReported`).
- **Improvement:** Require `(wins == old.wins + 1 && losses == old.losses) || (losses == old.losses + 1 && wins == old.wins)`.

### 2.4 Public `players/{uid}` read exposes `role: "gm"`
- **Where:** [firestore.rules](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/firebase/firestore.rules#L22-L24)
- **What happens:** `allow read: if true` lets anyone read every player document, including which accounts have `role: "gm"`.
- **Improvement:** Acceptable for a course project, or restrict `allow read: if signedIn();` if unauthenticated leaderboard reads aren't needed.

### 2.5 Repeated `get()` calls in `moves/{n}`
- **Where:** [firestore.rules](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/firebase/firestore.rules#L167-L183)
- **What happens:** `get(/databases/$(database)/documents/matches/$(matchId))` is called 5 times inside the `moves/{n}` rule (plus `existsAfter` in `aMove()`), using 6 of Firestore's 10-call per-request limit.
- **Improvement:** Bind `let match = get(...).data;` once inside a helper or rule block (supported in `rules_version = '2'`) to cut rule evaluation calls down and improve clarity.

---

## 3. Core Engine & Ability Edge Cases

### 3.1 `Majnoon` (`lure`) does not transfer `card.owner`
- **Where:** [abilities.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/abilities.js#L346-L361)
- **What happens:** When `Majnoon` lures an opponent's unit to your row, it moves the card object between rows without updating `victim.owner = seat` (unlike `graverobber`, which does update `chosen.owner = seat`).
- **Impact:** If you lure a `Royal Scribe` (`scribe`) and later destroy it (Scorch / Genie sacrifice), `scribe.onDestroyed` uses `match[card.owner]` ([abilities.js:418](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/abilities.js#L418)) and draws a card for your **opponent** instead of you. Similarly, if you lure an `Avenger` (`fish`), `makeCard(match, card.summons, card.owner)` sets the spawned card's `owner` to the opponent.

### 3.2 `Majnoon` + `Old Man of the Sea` (`burden`) lock-in
- **Where:** [abilities.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/abilities.js#L254-L278) and [isRidden](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/abilities.js#L671-L673)
- **What happens:** If Player 1's `Old Man` rides Player 2's unit and Player 1 then lures that unit onto Player 1's own row with `Majnoon`, `Old Man` stops squeezing it (`findUnit(match, turn, card.ridesOn)` searches the opponent's rows), yet `isRidden(match, card)` remains `true`—blocking Player 1 from using `Decoy` on their own lured unit.

### 3.3 `Water of Life` (`transform`) can be wasted with no sleepers
- **Where:** [game.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/game.js#L294-L296) vs [lines 316-318](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/game.js#L316-L318)
- **What happens:** `Tablet of Destinies` (`targetsSleeper`) is blocked by `canPlayCard` when you have no cards needing activation, whereas `Water of Life` (`targetsOwnRow`) can be played on any row even when nothing on that row needs activation (wasting the card).

### 3.4 `Resurrection` / `Graverobber` skips row choice for `Agile` units
- **Where:** [abilities.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/abilities.js#L93-L122) and [comeIntoPlay](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/abilities.js#L693-L702)
- **What happens:** Reviving or stealing an `agile` unit (`assyrian_horseman`) calls `comeIntoPlay(match, chosen, seat)` with `row = undefined`, so it always lands on its default `close` row without letting the player pick `close` or `ranged`.

### 3.5 `becomeCard()` doesn't clear `legendary` or `images`
- **Where:** [abilities.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/abilities.js#L607-L611)
- **What happens:** `becomeCard` deletes `transformsInto` and `summons` before `Object.assign(card, CARDS[id], ...)`. If a future card with `legendary: true` or `images` ever transformed into a normal card without those properties, they would remain on the object.

### 3.6 AI `PLANS` missing `scribe` (and `eye` / `gardens` awareness)
- **Where:** [ai.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/ai.js#L63-L125) and [cheapestSacrifice](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/ai.js#L282-L297)
- **What happens:** Because `scribe` draws a card only when destroyed (Scorch or Genie sacrifice), `tryOut` sees the immediate score loss of sacrificing it, not the `+cardWorth` card draw, unless `cheapestSacrifice` or `PLANS` accounts for it.

### 3.7 Legacy card naming & typos
- **Where:** [cards.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/cards.js#L143-L155) and [cards.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/cards.js#L431)
- **What happens:**
  - `AssyrinSpearman` uses PascalCase with a missing `a` and `name: "spearnabenfetry"`, which overflows the card name strip.
  - `rain` uses `image: "bad_wather.jpg"` (typo in asset filename).

---

## 4. UI, Architecture & Code Quality

### 4.1 Duplicate deck builder implementations & inconsistent persistence
- **Where:** [deck-builder.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/deck-builder.js), [lobby.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/lobby.js#L67-L90), and [deck-manager.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/deck-manager.js)
- **What happens:**
  - `deck-builder.js` (Single Player) and `lobby.js` (Multiplayer `#decks` view) each implement their own collection/deck rendering, stat calculations, and leader cycling. Adding a new deck rule (e.g., a Legendary card limit per deck) requires updating both files.
  - `deck-builder.js` keeps edits only in memory (lost on refresh), `lobby.js` persists under `"aom-lobby-decks"`, and `core/deck-manager.js` (`"aom-decks"`) is unused dead code.

### 4.2 Uncancelled `setTimeout` animations & match promises on restart
- **Where:** [match-flow.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/match-flow.js#L379-L449), [animate.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/animate.js#L202), and [ability-effects.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/ability-effects.js#L357)
- **What happens:** Unlike `lobby.js` (which tracks a `visit` token to ignore stale async callbacks after leaving), `match-flow.js` has no match-session token. If a player triggers "Play again" quickly before banners/animations finish, an older `next()` → `whatNext()` chain can fire into the new match.

### 4.3 `game-master.js` runs a permanent 500 ms `setInterval`
- **Where:** [game-master.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/game-master.js#L46)
- **What happens:** `setInterval(() => (button.hidden = !isOn()), 500)` runs continuously on every screen (Title, Menu, Codex, Lobby) even for non-GM players. Checking once when `startMatch` / `startOnlineMatch` opens the board would avoid idle polling.

### 4.4 Missing music files cause 404s in the console
- **Where:** [audio.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/audio.js#L24-L37)
- **What happens:** `MUSIC` lists `menu.mp3`, `battle.mp3`, `mesopotamia-1.mp3`, etc., while only `codex.mp3` exists in `game/assets/audio/music/`. Opening the menu or starting a match logs missing-file errors in DevTools until those tracks are added.

### 4.5 Legendary deck limit / stat counter not yet wired
- **Where:** [index.html](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/index.html#L147-L158), [deck.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/core/deck.js#L66-L95), and [deck-builder.js](file:///c:/Users/mrmus/Desktop/Age%20of%20Mithologyes/game/js/ui/deck-builder.js#L238-L257)
- **What happens:** `Tantal - of the Marshes` introduces `legendary: true`, and `game/assets/icons/deck_stats_hero.png` already exists, but `checkDeck()` does not cap Legendary cards per deck and the Deck Builder stats panel does not display a Legendary count yet.
