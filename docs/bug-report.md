# Bug report: online match stuck, both screens wait for the opponent

Written 2026-11-25 (night of the 24th). No code was changed. This is a report to fix later with Claude Code.

> How this was found: Hamza described the bug; access to his Chrome window was declined, so the cause below
> comes from reading the code, not from watching it happen. It matches the symptom exactly, but confirm it with
> the "How to check" step before fixing.

## Summary

Two players on **one PC, in two tabs (or two normal windows) of the same Chrome**. The match opens on both
screens, but **both screens think it's the opponent's turn**, and nobody can move. The match never goes on.

## Steps to reproduce

1. In Chrome, tab A: sign in as player **A**, open the lobby (`lobby-demo.html`), click **Host a match**.
2. In Chrome, tab B (same Chrome, same profile, not incognito): go to the menu, sign out, sign in as player **B**.
3. Tab B: open the lobby, **Join** A's game.
4. Both tabs count down ("The match starts in 3...") and open `index.html?match=<id>`.

## Expected

Tab A plays as the host (p1), tab B as the guest (p2). Tab A gets "Heads or tails?", tab B sees
"A is calling heads or tails...", and the match goes on turn by turn.

## Actual

Both tabs show the **waiting** screen (for example "A is calling heads or tails...", or later "Opponent's turn").
No tab gets the coin call or a turn. The game is stuck forever, with no error message.

## Cause

**Firebase Auth keeps one sign-in per browser profile, not per tab.** `game/js/net/firebase.js:19` uses
`getAuth(app)` with the default setting (local persistence: the sign-in is saved in the browser and shared by all
tabs of the same site). So in step 2, signing in as B in tab B **also signs tab A in as B**.

Then two things go wrong:

1. **The lobby doesn't notice the account change.** `game/lobby-demo.html:3025`
   `if (live) return;` ignores every later answer from `onPlayerChange`. So tab A's lobby still shows "A" and
   keeps `ME.uid` = A, even though the browser is now signed in as B. The comment there says it's for token
   refreshes, but a real account change is ignored too.
2. **The match page picks the seat from whoever is signed in now.** `game/js/ui/online-match.js:54`
   `const seat = data.host.uid === player.uid ? "p1" : ... "p2"`. When tab A opens the match page, the browser is
   signed in as B, so tab A gets **seat p2**. Tab B also gets **p2**. Nobody is p1.
3. **Only p1 can make the first move.** The coin toss is called by p1 only
   (`game/js/core/game.js:123`, and `game/js/ui/match-flow.js:302-307` `nextCoin`: p2 just shows
   `showCoinWait(...)`). Both screens are p2, so both wait for p1, who doesn't exist. (If the sign-ins happen in
   the other order, both tabs become p1 instead, and the match gets stuck on the first p2 turn.)

The new guard in `online-match.js:26-41` (uncommitted, written today) only catches an account change **after**
the match page has loaded. Here the change happened earlier, in the lobby, so the match page loads already
signed in as B and the guard never fires.

### Is it because of one PC, or because of GitHub?

- **One PC:** yes, in the sense above. Two tabs of the same Chrome profile can't be two players. Two different
  PCs (or two separate browser profiles) don't have this bug.
- **GitHub Pages:** not the cause. The bug is in both the committed code and today's uncommitted code. But note:
  the site on GitHub Pages only has what was pushed (last commit `0d54e10`, 2026-11-24 21:22). Today's
  uncommitted online fixes (`online-match.js`, `match-flow.js`, `online.js`, `accounts.js`, `lobby-demo.html`)
  are **not** on GitHub Pages yet. If one tab was on GitHub Pages and the other on Live Server (localhost),
  they are also two different sites with two different sign-ins, and they run different code, which can split
  the match apart in other ways. Test with both tabs on the same address.

## How to check (before fixing)

Open the browser console (F12) on each match tab and run:

```js
(await import("./js/net/firebase.js")).auth.currentUser.uid
```

If both tabs print the **same uid**, this is the bug.

## How to test two players on one PC today (no fix needed)

Use **two separate sign-in stores**, one per player:
- one normal Chrome window + one **Incognito** window (Ctrl+Shift+N), or
- two Chrome **profiles** (profile icon, top right, Add), or
- Chrome + Edge.

Use the same address in both (both Live Server, or both GitHub Pages).

## Suggested fix

1. **Lobby: react to an account change** (`game/lobby-demo.html`, around line 3022-3025). Instead of
   `if (live) return;`, compare the new player with `ME.uid`:
   - same uid: a token refresh, ignore it (what the line does now);
   - different uid, or signed out: cancel any hosted game and show the auth gate with a message like
     "This browser signed in as another account in another tab. For two players on one PC, use an incognito
     window or a second browser." (The same text the match page already uses at `online-match.js:39`.)
2. **Remember who joined the match, and check it on the match page** (`game/js/ui/online-match.js:54`). Before
   leaving the lobby (`lobby-demo.html:2321`), save the lobby's `ME.uid` in `sessionStorage` (per tab, not
   shared). On the match page, if `sessionStorage`'s uid is not the signed-in uid, stop with the same message
   instead of picking a seat.
3. **Optional, bigger change:** set Firebase Auth to per-tab sign-in with
   `setPersistence(auth, browserSessionPersistence)` in `game/js/net/firebase.js`. Then two tabs can be two
   players. The cost: players must sign in again in every new tab, and the lobby to match page jump
   (`location.href`, same tab) still works. Decide this with your partner; steps 1 and 2 are enough for now.
4. Add a line to `docs/multiplayer-plan.md` ("Testing on one PC: use incognito or two profiles").

## Part 2: PC + phone also went badly (update, same night)

Hamza used two different game accounts, and also tried with his phone as the second player; that "wasn't good"
either. The same-browser cause above can't happen between a PC and a phone (each device has its own sign-in), so
something else is going on there. Most likely cause, from the code and git (to confirm: which address each side
used, and what exactly went wrong on the phone):

**The two sides ran different versions of the game.**
- The phone can't open Live Server's `127.0.0.1`, so it was on GitHub Pages (or the PC's IP).
- GitHub Pages has only the pushed code: commit `0d54e10` (2026-11-24), on `test/demo` and `test/milestone-1`.
- The PC on Live Server runs today's **uncommitted** changes. They change the rules engine (`game/js/core/game.js`:
  a new `timeout` move and `waitingFor`) and the online flow (`game/js/ui/match-flow.js`: the sync check, the
  3-minute turn timer, the "never freeze" `try/catch` in `next()`, asking the coin again).
- The engine must be identical on both sides (`online.js` header: same seed + same decks + same moves = same
  match). With two versions:
  - the PC can send a `timeout` move the phone's engine doesn't know: the phone refuses it, the PC ends the match,
    and the two screens split;
  - the phone still has the old freezes that today's code fixed (`docs/online-sync-issues.md` items 1 and 2:
    `sending` stuck at `true`, and `game.busy` stuck at `true` when an animation throws). A slower phone makes
    these more likely, and once the phone freezes, the PC waits for it forever;
  - the old phone also has no sync check, so it can't warn "The two screens don't agree".

**Fix / how to avoid it:**
1. Test online play only with **the same version on both sides**: commit and push first, wait for GitHub Pages to
   update (a minute or two), then both devices open the **github.io** address, and press Ctrl+F5 (or clear the
   cache on the phone) so no old files are used.
2. Add a **version check** to a match: put a version string (e.g. `GAME_VERSION = "2026-11-25a"` in one file) into
   the match when hosting (`hostGame` in `game/js/net/online.js:71`) and joining (`joinGame`, line 99). If they
   differ, `online-match.js` stops with "Your opponent has another version of the game: both reload the page".
   This turns a silent freeze into a clear message.
3. If the phone still misbehaves with the same version on both sides, it's a real phone bug: note the screen, what
   was tapped, and the Console errors (phone Chrome: `chrome://inspect` from the PC), and add it here.

Related, already listed in `docs/online-sync-issues.md`: item 3 (no timeout when the other side never moves).
A turn timer or "the opponent isn't answering" message would at least end this kind of stuck match.
