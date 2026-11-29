# How *Age of Mythology* Works Under the Hood (Plain-English Guide)

> **How to use this document:**
> You can read this from top to bottom to understand how your game works without needing to read code — or **select all, copy, and paste the whole thing into Gemini** and ask: *"Help me turn this into a clear presentation / slide outline for my IT Project Management class."*

---

## 1. The Big Picture (The 3-Part Architecture)

Even though the game opens as a single web page (`game/index.html`) with no backend game server of its own, the code is cleanly separated into three layers:

1. **The Rulebook (`game/js/core/`) — Pure Game Logic**
   - Knows **only** the card game rules: how decks are built, how turns alternate, how abilities resolve, how rounds end, and how the AI bot thinks.
   - It knows **nothing** about HTML buttons, animations, sound effects, or the internet. You could run these exact same rules in a text terminal without a browser.
2. **The Screen & Theater (`game/js/ui/`) — What the Player Sees**
   - Draws the boards, cards, scores, lobby, and codex on screen, plays animations and sounds, and listens for your mouse clicks.
   - Whenever you click a card, it never alters the game state directly — it asks the Rulebook (or the Messenger in online mode) to approve and apply the move.
3. **The Messenger (`game/js/net/`) — Cloud Login & Multiplayer Bridge**
   - Connects the web page to **Google Firebase** (Authentication + Cloud Firestore database) so players can create accounts, host matches, join from another PC or phone, and send moves over the internet.

---

## 2. Where Does an Online Match Live? (PC vs. Cloud)

> **Important correction for your presentation:**
> It is very natural to assume *"the match runs on a cloud server, and my PC just asks for updates."*
> **In this game, the cloud does NOT run or calculate the match.**

Instead, the game uses a classic multiplayer architecture called **Deterministic Lockstep (Event Sourcing)**:

* **Think of two chess players in different cities.** Each player sits in front of their own physical chessboard at home, connected only by **one shared notebook in the cloud** (Google Firebase Firestore).
* **Starting the match:** Both players start from the exact same setup written in the cloud document (`matches/{matchId}`):
  * Player 1's deck list and Player 2's deck list
  * A single shared starting random number called `seed`
* **Making a move:** When you click a card, your PC does **not** move it on your board right away. Instead, your PC writes a tiny instruction to the shared cloud notebook (for example: *"Move #7: Player 1 plays card UID 14 onto Melee row"*).
* **Waiting for the echo:** Both your opponent's PC **and your own PC** listen to that cloud notebook (`watchMoves`). As soon as Move #7 appears in the notebook, **both PCs run the exact same local Rulebook (`applyAction` in `game/js/core/game.js`)** on their own copies of the board.
* Because both PCs started identically and executed the exact same numbered moves in the exact same order, both boards stay 100% synchronized without a cloud game server computing card powers or round winners.

---

## 3. Move IDs, Card IDs, and Data Structures (Are Hash Tables Used?)

Another common question is: *"Each move has an ID — is there a hash table managing those IDs?"*

Here is the exact, accurate breakdown so you can explain it confidently:

### A. Move IDs (`0, 1, 2, 3...`) — Sequential Counter + Database Transaction (NOT a Hash Table)
* Every match document in Firestore stores a simple counter: `moveCount` (starts at `0`).
* Moves are stored inside a sub-collection named `matches/{matchId}/moves/{n}`, where `n` is simply **0, 1, 2, 3, ...** in strict numerical order.
* **What happens if both players click at the exact same millisecond?** (For example, during the opening card redraw where both players act simultaneously.)
  * The function `sendMove` (`game/js/net/online.js`) wraps every move inside a **Firestore Transaction (`runTransaction`)** — an "all-or-nothing lock":
    1. Read the current `moveCount` (say `4`).
    2. Write the move at slot `moves/4`.
    3. Increase `moveCount` from `4` to `5`.
  * Google's cloud database enforces that **only one player can win slot `4`**. The second player's write automatically detects a collision, gets rejected, and the `retried` helper immediately retries it for slot `5`.
  * On top of that, server security rules (`firebase/firestore.rules`) reject any move whose ID does not match `int(n) == match.moveCount`, preventing skipped numbers or overwritten history.

### B. Card IDs (`uid: 1, 2, 3...`) — Sequential Counter
* When a match begins (`createCard` in `game/js/core/create-card.js`), every single card dealt into Player 1's deck and Player 2's deck is assigned a sequential unique ID (`match.nextUid++`: `1, 2, 3...`).
* Because both PCs build Player 1's deck and then Player 2's deck in the exact same loop order, Card `#17` on your screen is guaranteed to be the exact same card instance as Card `#17` on your opponent's screen.

### C. Where Hash Maps / Dictionary Lookups ARE Actually Used
Even though move IDs use an ordered counter, **hash-map (key-value dictionary) lookups are used all over the game** for instant $O(1)$ access:
* **Card & Ability Registries (`CARDS[id]`, `ABILITIES[id]`, `FACTIONS[id]`, `WISHES[id]`, `PLANS[id]`):** Instead of searching through a giant list every time a card is played, the game looks up any card or ability instantly by its text key (e.g., `CARDS["red_king"]`).
* **JavaScript `Map` and `Set`:**
  * `game/js/ui/animate.js` uses a `Map` (`uid -> screen rectangle`) to remember where every card was before a move so it can animate smoothly to its new spot.
  * `game/js/core/abilities.js` uses a `Set` (`hasFullGroup`) to quickly check whether all members of a card group (like the Ghouls) are currently on the battlefield.
  * `game/js/ui/lobby.js` uses `Map` collections (`games`, `liveGames`) to track open and in-progress matches by `matchId`.
  * `game/js/core/ai.js` uses a `Map` (`bestOfCard`) while testing candidate moves so it remembers the best play for each card.
* **JavaScript `WeakMap` (`cardOf` in `game/js/ui/card-factory.js`):** Links each visual HTML card element on the page directly to its underlying JavaScript card data object — and automatically frees memory when a card disappears from the screen.

---

## 4. Key Algorithms Powering the Game

### 1. Seeded Randomness — Mulberry32 PRNG (`game/js/core/random.js`)
* **The problem:** Standard `Math.random()` gives different results on two computers. If Player 1's PC shuffled the deck differently than Player 2's PC, online play would break immediately.
* **The solution:** The game uses a deterministic Pseudo-Random Number Generator (**Mulberry32**) stored inside `match.seed`. Given the same starting `seed`, `random(match)` generates the exact same sequence of numbers on both PCs — so coin flips, shuffles, random unit targets (`weakestUnits`), random shapeshifter art (`tantal_of_the_marshes`), and spread fire damage (`crimson_flame`) produce identical results on both screens.

### 2. Deck Shuffling — Fisher–Yates Shuffle (`game/js/core/deck.js`)
* Decks must have at least 22 unit cards (`MIN_UNITS = 22`) and at most 10 special cards (`MAX_SPECIALS = 10`).
* Before dealing hands, `shuffle(cards, match)` runs the classic **Fisher–Yates** algorithm: stepping backward from the last card to the first and swapping each card with a seeded random earlier slot. Every permutation has equal probability, and it finishes in a single pass.

### 3. Smooth Ordering Buffer — FIFO Queue (`queue` & `drain()` in `game/js/ui/match-flow.js`)
* **The problem:** Card animations take a fraction of a second (`game.busy`). If your opponent plays quickly and 2 moves arrive from the cloud while an animation is still playing, applying them immediately would overlap and scramble the screen.
* **The solution:** Incoming moves are pushed into a **First-In, First-Out (FIFO) Queue** (`queue.push`). When the current animation finishes, `drain()` pulls the oldest move (`queue.shift`), applies it, animates it, and repeats until the queue is empty.

### 4. Desync Self-Check (`summaryOf()` & `checkSync()` in `game/js/ui/match-flow.js`)
* Because both PCs run the match independently from the same move log, any rare mismatch would cause the two screens to disagree.
* Whenever a PC uploads a move, it attaches a compact text fingerprint (`sync: { at, state }`) summarizing turn number, round wins, row totals, and card counts.
* When the receiving PC processes that move `n`, `checkSync()` compares its own local board fingerprint against the sender's fingerprint. If they don't match, the UI flags `"The two screens don't agree"` immediately instead of silently drifting apart.

### 5. Single-Player Bot AI — Look → Try → Decide (`game/js/core/ai.js`)
* **1. Look (`situation`):** Summarizes the board — current score lead, rounds won, cards left in hand, and whether the opponent already passed.
* **2. Try (`everyPlay` & `tryOut`):** Uses JavaScript's `structuredClone(match)` to make an invisible sandbox clone of the entire match, legally tests every possible card/row/target/leader move through `applyAction`, and measures the score swing (`leadOf(copy) - leadOf(match)`) plus strategic card plan weights (`PLANS`).
* **3. Decide (`choosePlay`):** Runs an ordered checklist (`AI_LEVELS.hard` vs `AI_LEVELS.easy`) — deciding whether to pass early when safely ahead or behind, play spy/weather/scorch/leader cards, or pick the highest-value unit play.

### 6. Smooth Card Animations — FLIP Technique (`game/js/ui/animate.js`)
* When the board re-renders after a move, cards don't just teleport. The renderer uses the **FLIP** technique:
  1. **First:** Snapshot every card's exact screen coordinates by its `uid` (`takeSnapshot`).
  2. **Last:** Re-render the HTML into the new rows/piles.
  3. **Invert:** Calculate how far (`dx`, `dy`, `scale`) each card moved from its old box to its new box.
  4. **Play:** Animate the glide cleanly using the browser's built-in **Web Animations API** (`animateCards`).

---

## 5. Accounts, Lobby, and Cloud Security

* **Frictionless Accounts (`game/js/net/accounts.js`):**
  Players only type a **nickname** and a **password** — they never have to type an email address or meet strict password length prompts. Under the hood, the app converts the nickname to `<lowercase_nickname>@aom.local` and appends `"#aom-key"` to the password before passing it to Firebase Authentication, storing public stats (nickname, wins, losses) in `players/{uid}`.
* **Lobby & Spectator Mode (`game/js/ui/lobby.js` & `online-match.js`):**
  The lobby streams open rooms and live games from Firestore in real time (`watchLobby`). Even spectators can open `?match=<id>` — because matches are just an ordered list of moves (`0, 1, 2...`), any viewer's browser can replay the moves from `0` and watch the game live.
* **Server-Side Bouncer (`firebase/firestore.rules`):**
  Even without a custom game server, Firestore's security rules enforce who is allowed to touch what:
  * Only logged-in players can read or create matches.
  * Only the match's `host` or `guest` can write moves.
  * Moves must use the exact next sequential index (`int(n) == match.moveCount`) and cannot be edited or deleted once written.
  * Turn timeouts (`TURN_LIMIT_MS` = 3 minutes in `match-flow.js`) prevent AFK stalling.

---

## 6. Project-Management View (Why It Was Built This Way & Trade-Offs)

For an **IT Project Management** presentation, these architectural choices make great talking points:

* **Why Serverless (Static Web App + Firebase) instead of a dedicated game server?**
  * **Zero server hosting cost & zero DevOps maintenance:** The frontend is pure HTML/CSS/JS modules (no build tools or frameworks needed), hosted statically, while Firebase handles auth and real-time sync on the free tier.
  * **Fast solo/small-team iteration:** Separating `core/` from `ui/` and `net/` lets game rules be tested automatically with test scripts without launching browsers, and lets the exact same engine power single-player AI, online multiplayer, and live match spectating.
* **Known Trade-Offs (Honest Limitations to Mention):**
  * **Client-side trust:** Because both browsers run the rules locally and Firebase has no game-logic server, a user tampering with their own browser code could try sending invalid moves — though `applyAction` checks legality on the opponent's screen and `summaryOf` catches tampering as a desync.
  * **Browser tab / mobile background sleep:** Real-time WebSocket listeners (`onSnapshot`) can stall if a phone locks its screen or a browser tab sleeps in the background, and refreshing mid-game currently relies on replaying from the move log cleanly.

---

## 7. Ready-to-Use Presentation Structure & Q&A Notes

If you paste this file into Gemini, you can ask it to build slides around these 5–6 points:

1. **System Overview:** Clean 3-layer separation (`core` rules, `ui` presentation, `net` Firebase cloud).
2. **Online Architecture:** Deterministic Lockstep — the cloud is a shared numbered notebook, not a game server; both PCs run identical engines.
3. **Concurrency & Data Integrity:** How sequential move counters + Firestore atomic transactions prevent two players' simultaneous clicks from colliding.
4. **Core Algorithms:** Mulberry32 seeded randomness (making randomness identical on two PCs), Fisher–Yates deck shuffle, FIFO move queue, FLIP animations, and `structuredClone` AI simulation.
5. **Security & Project Trade-offs:** Firestore security rules, frictionless nickname login, serverless cost savings vs. browser-tab/client-trust trade-offs.

**Likely Professor Questions (Quick Answers):**
* *"Wait — so if the PC runs the match, what happens if both players click at the exact same time?"*
  Firestore transactions lock `moveCount` so whoever hits the database first gets `moves/n`, and the second player's write automatically retries as `moves/(n+1)`. Both PCs then play `n` and `n+1` in the same order.
* *"How do random card effects stay the same on two different computers?"*
  Both PCs receive the exact same starting `seed` number when the match begins and run the deterministic Mulberry32 generator instead of `Math.random()`.
* *"Why didn't you put all the game logic on a backend server?"*
  For a class/web project, running the engine identically in both browsers via Firebase Firestore avoided building, paying for, and maintaining a 24/7 stateful WebSocket server while still supporting accounts, lobbies, matchmaking, live spectating, and leaderboards.
