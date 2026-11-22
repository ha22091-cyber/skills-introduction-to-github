# Firebase: what's where

The game talks to Firebase (accounts and the database). Everything about it, in one place.

## The files

| File | What it is |
|---|---|
| `game/js/net/firebase-config.js` | Your project's address (the `firebaseConfig` block from the console). **Paste it here.** Not secret. |
| `game/js/net/firebase.js` | Starts Firebase. Everything online uses `auth` (accounts) and `db` (database) from here. |
| `game/js/net/accounts.js` | Sign up, sign in, sign out with a nickname and a password. |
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
| `players` | account (its id = the account's uid) | `nickname`, `wins`, `losses`, `createdAt` | only that player, only wins/losses, +1 at a time |
| `connectionTest` | test run | (deleted right away) | signed-in accounts |

Coming with the lobby and online matches: `matches` (open games and their moves).

## Good to know

- **No "forgot password".** Firebase resets passwords by email, and the made-up addresses have no mailbox. If a
  player forgets theirs: Console > Authentication > Users > find `nickname@aom.local` > ⋮ > Delete account, and
  their player in Firestore > Data > `players`. They sign up again with the same nickname (their wins start over).
- **Nicknames are unique, whatever the capitals**: DuneWalker and dunewalker are the same account.
- **Free plan (Spark) is enough**: up to 50,000 reads and 20,000 writes a day.
