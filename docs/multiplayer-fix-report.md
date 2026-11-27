# Why online matches got stuck, and what was fixed (2026-11-25)

## The problem
Sometimes an online match got stuck on one side: one player could play, but on the other screen nothing happened,
as if the game didn't know whose turn it was.

## How online play works (one minute)
Both computers run the same rules engine. Only the **moves** travel through Firebase. Every move, yours too, is
carried out when it comes back from the database, in the same order on both screens. Same seed + same decks + same
moves = the same match on both computers. So there are only two ways for a match to get stuck:

1. **One screen freezes**: it stops carrying out moves (it thinks it's still "busy").
2. **The two screens disagree**: each one holds a slightly different match. Screen A thinks it's p2's turn, screen B
   thinks it's p1's turn, and each one refuses the other's moves. That's exactly "it doesn't know who plays next".

## What was wrong
| # | Problem | What you saw | Fixed? |
|---|---|---|---|
| 1 | Any error during an animation or a banner left `game.busy = true` for good. From then on, that screen ignored all clicks and every move from the other player. (Antigravity's #2) | One side frozen, the other still playing | **Yes** |
| 2 | **The coin call and the card carousel (Resurrection) close when you click.** If the move then failed to send (a short network drop), nothing opened again. Both players waited forever. (Not in Antigravity's list) | Stuck at the coin toss, or after a Resurrection card | **Yes** |
| 3 | Nothing could tell when the two screens disagreed. Possible causes: one computer ran an **older cached `cards.js`** (Live Server on one PC and the hosted copy on the other, or no Ctrl+F5 after an update), or the Game Master check failed on only one computer and silently said "no GM". (Not in Antigravity's list) | Each side waiting for the other | **Yes**: now detected and announced; the GM case is now prevented |
| 4 | A move skipped by the database (the match was already over) left "sending" switched on, so your clicks were ignored. (Antigravity's #1) | Clicks did nothing | **Yes** |
| 5 | If your account couldn't be loaded, the match page stayed on "Connecting..." forever. (Antigravity's #5) | "Connecting..." never ends | **Yes** |
| 6 | Joining a game whose host time wasn't filled in yet said "This game's host has left." (Antigravity's #8) | Wrong error when joining | **Yes** |
| 7 | "Players online" could throw an error just after signing out. (Antigravity's #9) | An error in the Console | **Yes** |
| 8 | While you waited for the other player, only a short banner said whose turn it was. | Not sure who's playing | **Yes**: the strip at the top now says "Waiting for X to play..." |
| 9 | **Two windows of the same browser share one sign-in.** You test with two windows on one PC. If both are the same browser (not one private window), signing in as player 2 also turned window 1 into player 2. Window 1 then sent moves for a seat that wasn't its own, the database refused them, and the match seemed stuck. | One side "can't play" | **Detected**: the match now stops with "Another account signed in". **Use two different browsers (Chrome + Edge), or one normal + one private window.** |
| 10 | If a player closed the game or stopped playing, the other one waited forever. | Waiting forever | **Yes: the turn timer** (below) |

## The turn timer (your design)
- A player who makes **no move for 3 minutes loses**. In the **last 30 seconds**, the strip at the top counts down
  on both screens: "25 s left to make your move!" on theirs, "X has 25 s left, then you win" on yours.
- At 0, **the waiting player's screen** sends a new move, `{ type: "timeout", seat }`. It goes through the database
  like every other move, so both screens end the match the same way. The end screen says "X ran out of time".
- The engine (`core/game.js`) accepts `timeout` only while the match is waiting for the **other** player. The new
  function `waitingFor(match)` tells who that is: the host at the coin toss, whoever hasn't finished redrawing,
  whoever is choosing a card, or whoever's turn it is. If both are still redrawing, nobody can win by timeout.
- The engine never reads the clock (the time is different on each computer, and the engine must stay the same on
  both). The 3 minutes are counted on the screen side, in `ui/match-flow.js` (`TURN_LIMIT_MS`, `COUNTDOWN_MS`:
  change the numbers there).
- The clock starts again after every move. A reload of the page also starts it again (a known limit).
- This also fixes "the host disappears before calling the coin": after 3 minutes the guest wins.

## What changed in the code
- `game/js/ui/match-flow.js`
  - `next()` now uses `try / catch`. If showing a move fails, the error goes to the Console (F12) and the match
    goes on anyway. `whatNext()` frees the screen if a banner fails.
  - **The sync check.** Each move you send carries a one-line summary of your match: whose turn, the round, the
    lives, how many cards are where, the power on each row, and the position of the random numbers. The other
    screen compares it with its own summary at the same point of the log. If they differ, both players see
    "The two screens don't agree: press Ctrl+F5". The Console shows both lines, so we can see what differs.
  - `askAgain()`: if a move you clicked didn't go out, the coin call, the card carousel or the redraw window opens again.
- `game/js/net/online.js`: `sendMove` now says whether it wrote the move. The "host has left" check and the
  presence guards are fixed.
- `game/js/ui/online-match.js` + `game/js/net/accounts.js`: a clear "No connection" message instead of "Connecting..."
  forever. If the Game Master check fails, the match doesn't start, so the two screens can't end up different.
- `game/lobby-demo.html`: the same "No connection" message in the lobby, and "ran out of time" when watching.
- `game/js/core/game.js`: the `timeout` move and `waitingFor(match)` (the turn timer, below).
- `game/js/ui/coin-toss.js`: `hideCoin()`, so the coin goes away if the match ends before the call.

## How it was tested
- The four files have no syntax errors (checked with `deno lint`).
- The sync summary in 200 simulated matches (4,977 moves): two screens that agree **never** raised a false alarm.
  A different shuffle was caught in 200 of 200 matches, and a card with a different power in 200 of 200.
- The `timeout` move: 9 of 9 engine checks pass (who may claim it at the coin, the redraw, and a turn; that it ends
  the match; that it isn't allowed after the end). 100 full AI matches still finish normally.
- **Not tested yet: a real online match on two screens, or the countdown on screen.** That needs you (see below).

## What you should do now
1. For two players on one PC: **two different browsers** (Chrome + Edge), or one normal and one **private**
   window (Ctrl+Shift+N in Chrome). Not two normal windows of the same browser.
2. Press **Ctrl+F5** in both (reload without the cache), so both run the newest code.
3. Play an online match. If it gets stuck, press **F12 → Console** on both screens and send Claude what's in red.
   If you see "The two screens don't agree", send the two lines after "OUT OF SYNC".

## Still not fixed (suggestions for later)
- Connection tracking ("is the opponent still online?"): you weren't sure about it, so it isn't built. The timer
  covers the same case (a closed tab makes no moves).
- The lobby cancels your hosted game when the tab is hidden (on a phone, switching apps cancels it).
- If the opponent gives up while your card view or the Game Master panel is open, the end screen opens behind it.
- The Genie wish can open while your previous move is still on its way. Then the wish is lost (the card stays in
  your hand, so you can make it again).
- The full list from Antigravity: `docs/online-sync-issues.md` (items 3, 4, 6, 7, 10–17 are still open).
