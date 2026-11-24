# Firebase: what's where

The game talks to Firebase (accounts and the database). Everything about it, in one place.

## The files

| File | What it is |
|---|---|
| `game/js/net/firebase-config.js` | Your project's address (the `firebaseConfig` block from the console). **Paste it here.** Not secret. |
| `game/js/net/firebase.js` | Starts Firebase. Everything online uses `auth` (accounts) and `db` (database) from here. |
| `game/js/net/accounts.js` | Sign up, sign in, sign out with a nickname and a password. |
| `game/js/net/online.js` | The lobby (open games, live games, players online, leaderboard) and the moves of online matches. |
| `game/firebase-test.html` | Open it with Live Server: it checks the connection, step by step, and says what to fix. |
| `firebase/firestore.rules` | The database's rules: who may read and write what. **Copy it into the console** (below). |

This folder (`firebase/`) is outside `game/` on purpose: it isn't part of the game's pages, it's for the console.

## Setting up the project (once)

1. **Config.** Console > the gear (Project settings) > Your apps > `</>` (Web) > Register. Copy the values of
   `firebaseConfig` into `game/js/net/firebase-config.js` (or paste the block in the chat with Claude).
2. **Accounts.** Build > Authentication > Get started > Sign-in method > **Email/Password** > Enable > Save.
   (Players never see an email: the nickname becomes a made-up address inside the code.)
3. **Database.** Build > Firestore Database > Create database > the location nearest you (can't be changed later) >
   test mode.
4. **Rules.** Build > Firestore Database > **Rules**: delete what's there, paste all of `firebase/firestore.rules`,
   **Publish**. Do this again every time that file changes.
5. **Check.** Open `game/firebase-test.html` with Live Server: every line should be green.

## What the database holds (for now)

| Collection | One document per | Fields | Who can write |
|---|---|---|---|
| `players` | account (its id = the account's uid) | `nickname`, `wins`, `losses`, `createdAt`, and `role: "gm"` for a Game Master | only that player, only wins/losses, +1 at a time (`role`: only you, in the console) |
| `connectionTest` | test run | (deleted right away) | signed-in accounts |
| `matches` | match, from "Host a match" on | `status` (waiting/playing/over), `host`, `guest` (nickname, wins, deck), `players`, `seed`, `moveCount`, `rounds`, `winner`, times, `p1Reported`/`p2Reported` | the host makes and cancels it; one other player joins; only the two players change it after that, and only in the allowed ways |
| `matches/{id}/moves` | move of that match (0, 1, 2...) | `n`, `seat`, `move`, `by`, `at` | only the two players, only their own seat, only the next number; never changed |
| `presence` | player in the lobby | `nickname`, `watching`, `lastSeen` | only that player |

**Since 2026-11-22 the rules file has the lobby and the matches: publish it again** (step 4 above), or the lobby
and online matches will be refused ("The database said no").

## Making someone a Game Master

A Game Master sees the opponent's hand and both decks, can take any card into his hand, and has match controls
(win or lose a round, get a life back, end the match). In the game: the 👑 GM button under Give up, or the G key.

1. The player makes an account in the game (Multiplayer > Create new account).
2. Console > Firestore Database > Data > `players` > click that player's document (its `nickname` field says who).
3. **Add field**: name `role`, type **string**, value `gm` > Add.
4. In the game, that player logs in once (Multiplayer > Log in). From his next match on (single player too), the
   powers are there. To take them away: delete the `role` field.

Players can't give themselves this: the rules refuse any `role` written by the game. Only the console can.

## Good to know

- **No "forgot password".** Firebase resets passwords by email, and the made-up addresses have no mailbox. If a
  player forgets theirs: Console > Authentication > Users > find `nickname@aom.local` > ⋮ > Delete account, and
  their player in Firestore > Data > `players`. They sign up again with the same nickname (their wins start over).
- **Nicknames are unique, whatever the capitals**: DuneWalker and dunewalker are the same account.
- **Free plan (Spark) is enough**: up to 50,000 reads and 20,000 writes a day.
