# Online Play, Sync & Project Bugs (To Fix Later)

Found during code review on 2026-11-24. Part 1 covers **online play, Firebase sync, and match-lockup issues**; Part 2 covers **other bugs and gaps across the project folder** (phone/mobile UI & touch layout issues are intentionally left out for now).

## Part 1: Online Play & Sync Issues

---

## 1. `sending` flag can stay `true` forever, blocking all moves

- **Where:** `game/js/ui/match-flow.js` (`sendMove`, lines 172–184; `drain`, lines 160–169) and `game/js/net/online.js` (`sendMove`, lines 188–197).
- **What happens:**
  - When a player makes a move, `sendMove` sets `sending = true` and rejects every subsequent move except `giveUp` while `sending` is `true` (`if (action.type !== "giveUp" && (game.busy || sending)) return false;`).
  - `sending` is only reset to `false` in two places: if `online.send(action)` throws/rejects, or when that player's move comes back from Firestore through `drain()`.
  - In `online.js`, `sendMove` checks `if (match.status !== "playing") return;`. If the match is not `"playing"`, the function resolves cleanly **without throwing** and **without writing a move**, so `drain()` never receives it and `sending` remains `true`.
  - There is also no timeout or visual "Sending..." feedback: on a slow or momentarily stalled network, the card stays in the player's hand and taps appear silently ignored until the database echoes the move back.
- **How to fix later:**
  - Return a result or throw/reset `sending = false` when `sendMove` skips writing (`status !== "playing"`).
  - Add a safety timeout (or reset `sending` in a `finally` / timeout fallback) and show subtle feedback while a move is in flight.

---

## 2. Unhandled errors inside `next()` leave `game.busy = true` permanently

- **Where:** `game/js/ui/match-flow.js` (`carryOut`, lines 232–262; `next`, lines 266–305; `ready`, lines 372–381).
- **What happens:**
  - `carryOut` calls `next(action, played, before)` (an `async` function) without `await` or `.catch()`.
  - `next` sets `game.busy = true` at the start (line 267) and only clears it at the end via `ready()` (line 373) or `endScreen()` (line 456).
  - If any error occurs during animations, effects, sounds, or DOM updates (`drawMove`, `readAbilityEffects`, `playAbilityEffects`, `showChanges`, `cardShown`), the returned Promise rejects silently, `whatNext()` / `ready()` never runs, and **`game.busy` stays `true` forever**. Both local clicks and the incoming move queue (`drain()`) freeze for the rest of the session.
- **How to fix later:**
  - Wrap the body of `next()` in `try { ... } finally { ... }` (or attach `.catch()`) so `game.busy` is guaranteed to reset and `whatNext()` / `ready()` can recover instead of permanently locking the board.

---

## 3. Host or opponent disconnect / backgrounding stalls the match with no recovery

- **Where:** `game/js/ui/match-flow.js` (`nextCoin`, lines 194–198; `nextRedraw`, lines 393–403), `game/lobby-demo.html` (`pagehide`, lines 2993–2997; `stillWaiting`, line 2268).
- **What happens:**
  - **In the lobby:** `pagehide` immediately calls `net.cancelGame(hosting.id)`. Switching apps or locking a device can trigger `pagehide` or pause the 60s `stillWaiting` timer, cancelling or hiding the open match after `WAITING_GONE_MS` (150 seconds).
  - **At the coin toss:** Only `p1` (host) can call heads or tails (`nextCoin`). `p2` (guest) is stuck on `showCoinWait` (`"...is calling heads or tails..."`) with no timeout if `p1` disconnected during the 3-second lobby-to-match redirect (`lobby-demo.html`, lines 2311–2323).
  - **Mid-match:** If either player closes the tab, loses connection, or pauses their browser, the other player waits forever (there is no opponent presence indicator, turn timer, or "Claim win" option, as noted in `docs/multiplayer-plan.md`).
- **How to fix later:**
  - Add a turn/inactivity timer or a "Claim win" option when the opponent hasn't responded for a set duration (and an auto-coin fallback if the host doesn't call within e.g. 20–30 seconds).
  - Avoid cancelling a hosted match prematurely on temporary `pagehide` if the player is only backgrounding the tab (rely on `lastSeen` expiry or explicit Cancel instead).

---

## 4. Device clock vs. Firestore server timestamp comparison (`Date.now()`)

- **Where:** `game/js/net/online.js` (`joinGame`, line 104) and `game/lobby-demo.html` (`onLobby`, lines 2182–2184).
- **What happens:**
  - `Date.now() - ms(match.lastSeen) > WAITING_GONE_MS` (150 seconds) and `now - (net.ms(m.lastMoveAt) || now) < PLAYING_GONE_MS` (15 minutes) compare the **player's local device clock** against Firestore's **server timestamp**.
  - If a player's device clock is ahead or behind by more than ~2.5 minutes (manual clock or wrong timezone/skew), open games disappear from their lobby or `joinGame` immediately throws `"This game's host has left."`.
- **How to fix later:**
  - Estimate clock offset against Firestore server time once on sign-in/lobby load (e.g., write or read a server timestamp and compute `serverOffset = serverTime - Date.now()`), or filter stale games using server-relative timing.

---

## 5. Auth check in `online-match.js` can hang on `"Connecting..."` or leak listeners

- **Where:** `game/js/ui/online-match.js` (line 25) and `game/js/net/accounts.js` (`onPlayerChange`, lines 78–84).
- **What happens:**
  - `const player = await new Promise((resolve) => accounts.onPlayerChange(resolve));` waits for `onAuthStateChanged`, which then awaits `loadPlayer(user.uid)`.
  - If `loadPlayer` fails (network drop when loading `players/{uid}`), `onAuthStateChanged`'s async callback rejects inside Firebase without calling `back(...)`, so the Promise **never resolves or rejects** and the match screen stays stuck on `"Connecting..."`.
  - The `onPlayerChange` subscription is also never unsubscribed after resolving.
  - Because `lobby-demo.html` → `index.html?match=<id>` is a full page navigation (`location.href`), strict privacy settings or in-app browsers that isolate/clear storage between pages can drop the Firebase session and send the user to `"Sign in first"`.
- **How to fix later:**
  - Add `try/catch` around `loadPlayer(user.uid)` (or add a timeout + error handler in `startOnline`), and store and call the unsubscribe function returned by `onPlayerChange` as soon as the Promise settles.

---

## 6. Firestore rules deployment & transaction contention notes

- **Where:** `firebase/firestore.rules` and `game/js/net/online.js` (`retried`, lines 57–66).
- **Notes to verify when debugging:**
  - Make sure the latest `firebase/firestore.rules` (updated 2026-11-22 for `matches`, `moves`, and `presence`) is published in the Firebase Console—if the database is still on 30-day Test Mode, reads/writes stop completely once Test Mode expires.
  - `retried()` in `online.js` only retries `"permission-denied"` errors (up to 5 attempts). In production Firestore, concurrent transaction conflicts normally surface as `"aborted"` (which `runTransaction` retries internally up to 5 times), and temporary offline/flaky mobile connections surface as `"unavailable"` or `"deadline-exceeded"`. If all retries fail, `sendMove` shows `"Your move wasn't sent"` and resets `sending = false`, requiring the player to try the move again.

---

## 7. Genie wish UI can still open while `sending === true`, dropping the wish

- **Where:** `game/js/ui/play-card.js` (lines 35–59), `game/js/ui/wish.js` (`openWish`, lines 54–58), and `game/js/ui/match-flow.js` (`sendMove`, lines 172–184).
- **What happens:**
  - Neither `play-card.js` nor `openWish()` checks `sending`. While a previous move is still in flight to Firestore (`sending === true`, `game.busy === false`), tapping a card still picks it up, and tapping **Genie** opens the full Wish + Sacrifice flow.
  - When you click **Grant the wish**, `grant()` closes the wish UI and calls `sendMove()`, which silently returns `false` because `sending` is `true`, discarding your move.
- **How to fix later:**
  - Expose or check a `canAct()` / `isSending()` guard in `play-card.js` (`pickUp`) and `wish.js` (`openWish`) so cards cannot be picked up or wishes opened while `sending` or `game.busy` is `true`.

---

## 8. `joinGame` fails with `"This game's host has left."` if `lastSeen` is `null` or pending

- **Where:** `game/js/net/online.js` (`ms`, line 44; `joinGame`, line 104).
- **What happens:**
  - `ms(time)` returns `0` when `time` is `null` or missing. Unlike `lobby-demo.html` (`net.ms(m.lastSeen) || now`), `joinGame` runs `if (Date.now() - ms(match.lastSeen) > WAITING_GONE_MS)`.
  - If `match.lastSeen` is `null` or still pending a server timestamp, `Date.now() - 0` is huge and falsely throws `"This game's host has left."`.
- **How to fix later:**
  - Guard the check so it only expires when `match.lastSeen` has a timestamp (e.g., `const seen = ms(match.lastSeen); if (seen && Date.now() - seen > WAITING_GONE_MS)`).

---

## 9. `presence` (`here()` / `gone()`) throws synchronously if `auth.currentUser` is `null`

- **Where:** `game/js/net/online.js` (`uid`, line 41; `here`/`gone`, lines 139–145) and `game/lobby-demo.html` (line 3038).
- **What happens:**
  - `uid()` returns `null` when nobody is signed in. Calling `doc(db, "presence", uid())` throws a synchronous error inside `setInterval` or `pagehide` before `.catch(...)` can attach.
- **How to fix later:**
  - Return early in `here()` and `gone()` (`if (!uid()) return Promise.resolve();`).

---

## 10. Overlays (`#picker`, `#gm-panel`, `#wish`) stay on top when a match ends remotely

- **Where:** `game/js/ui/match-flow.js` (`endScreen`, lines 441–459), `game/css/picker.css` (lines 7–10), `game/css/match.css` (lines 420–423).
- **What happens:**
  - If the opponent gives up while you have Card View / Resurrection (`#picker`, `z-index: 90`) or the Game Master panel (`#gm-panel`, `z-index: 105`) open, `endScreen()` only calls `hideRedraw()` and opens `#end-screen` (`z-index: 70`) **behind** those overlays.
  - `#wish` and `#wish-bar` are also not cancelled/closed when `endScreen()` runs.
- **How to fix later:**
  - Close `#picker`, `#gm-panel`, `#wish`, and `#wish-bar` inside `endScreen()` before showing `#end-screen`.

---

## 11. Duplicate error UI in `online-match.js` `stop()`

- **Where:** `game/js/ui/online-match.js` (`stop`, lines 91–98).
- **What happens:**
  - On connection/load failure, `stop()` calls `showWarning(title, [text])` (`z-index: 110`) **and** opens `#end-screen` (`z-index: 70`) with the exact same `title` and `text`, forcing the player to click OK on the warning just to see the same message and the "Back to the lobby" button underneath.
- **How to fix later:**
  - Either show only `#end-screen` (with the error message and "Back to the lobby" button), or show only the warning and navigate back on OK.

---

## Part 2: Other Bugs & Gaps Across the Project Folder

## 12. Missing music files cause 404 console errors on every screen except Codex

- **Where:** `game/js/ui/audio.js` (`MUSIC`, lines 24–37) and `game/assets/audio/music/`.
- **What happens:** `MUSIC` references `menu.mp3`, `mesopotamia-1/2.mp3`, `arabs-1/2.mp3`, `monsters-1/2.mp3`, `kurds-1/2.mp3`, and `battle.mp3`, but only `codex.mp3` exists in `game/assets/audio/music/`. Every other screen logs a missing-file console warning when music tries to start.

## 13. Missing icons/placeholders for the 3 new Old Mesopotamia abilities

- **Where:** `game/js/core/abilities.js` (`eye`, `scribe`, `gardens`, lines 367–401) and `game/js/ui/card-factory.js` (`ABILITY_ICONS`, `ABILITY_PLACEHOLDERS`, lines 20–61).
- **What happens:** `eye`, `scribe`, and `gardens` are implemented in `abilities.js` and validated in `create-card.js`, but have no entries in `ABILITY_ICONS` or `ABILITY_PLACEHOLDERS` in `card-factory.js`, so any card using them will fall back to `"★"`.

## 14. Card data & Codex lore gaps

- **Where:** `game/js/core/cards.js` (lines 143–155) and `game/js/core/lore.js`.
- **What happens:**
  - `AssyrinSpearman` in `cards.js` has a typo in its id and display name (`"spearnabenfetry"`, which overflows the card width) and duplicates `archer`'s quote (`"One breath. One arrow."`).
  - `old_man_of_the_sea` has no entry in `lore.js`, so `game/codex-demo.html` displays *"No story written yet"*.

## 15. Stale selection state in `play-card.js` when ending via `Give up`

- **Where:** `game/js/ui/play-card.js` (lines 14–17, 56, 61–68).
- **What happens:**
  - If a player picks up a card (`picked` and `places` are set) and then holds **Give up** (`holdToConfirm` runs on `pointerdown`/`setInterval`, not `click`), `putBack()` is never called before `#end-screen` opens.
  - Line 56 uses `document.querySelector(place.selector).classList.add("target")` without optional chaining (`?.`), unlike line 64 (`?.classList.remove("target")`), which would throw if a selector ever failed to match.

## 16. `checkDeck()` doesn't reject negative or non-integer card counts

- **Where:** `game/js/core/deck.js` (`checkDeck`, lines 81–94).
- **What happens:** `checkDeck` verifies `copies > card.count`, `units < 22`, and `specials > 10`, but does not check `copies < 0` or `!Number.isInteger(copies)` (relevant only if a saved deck in `localStorage` or a deck sent to Firestore is tampered with).

## 17. Minor AI, Menu & Unused-File Quirks

- **AI Genie sacrifice (`game/js/core/ai.js`, `cheapestSacrifice`, lines 282–297):** If `several` is used, `0`-power units sorted to the front are included in the sacrifice list before `paid >= cost` is checked.
- **Main menu timer (`game/js/ui/main-menu.js`, lines 69, 140):** `setTimeout(() => select(0, false), 950)` fires even if `leaving` or `signing` became `true` before 950 ms elapsed.
- **Unused legacy files:** `game/js/core/deck-manager.js` is not imported anywhere (`lobby-demo.html` uses its own `aom-lobby-decks` localStorage key), and `game/assets/sm/lyria_rivia_grey_rider.jpg` and `lyria_rivia_trebuchet.jpg` are unused assets.
