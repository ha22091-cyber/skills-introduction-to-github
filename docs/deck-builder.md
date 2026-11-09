# The deck builder: how it works

Built 2026-11-04, inspired by the reference project's deck builder (`DeckMaker` in its `gwent.js`), adapted to
this project's `core/` (rules) vs `ui/` (screen) split and to having no factions yet.

**2026-11-04, revised the same day**: the first pass only copied the reference's *mechanic*, not its *look* -
flat rows of small default-size cards, no visual hierarchy. Went back to the reference's actual CSS
(`#deck-customization` in its `index.html` + `css/style.css`) for the composition and rebuilt to match it:
three columns (collection left, leader/stats/actions in the middle, your deck right), bigger cards, and buttons
that reuse this project's own `.overlay-button` style (`css/match.css`) instead of plain unstyled `<button>`s.
The reference positions everything with hand-tuned `vw`/`%` absolute coordinates (hundreds of magic numbers);
this version uses flex layout with the project's existing `--px` scaling instead, same visual composition,
without the fragility.

**Background**: the reference puts every one of its screens on the same picture (`main { background-image:
url(board.jpg) }` - one shared background, not a per-screen choice). This project already has that exact board
picture, already in use and already credited as reference art (`assets/board/boardvd.jpg`, `#board-screen` in
`css/board.css`) - so the deck builder now uses that same file with a dark scrim over it, instead of either a
flat color or a new image pulled from the reference folder. The middle column also got the same bordered-panel
treatment as the two card panels (it's `.deck-panel` too now), so it reads as a third matching panel instead of
loose controls floating over the picture.

**2026-11-04, a third pass**: added a leader carousel (left/right arrows, `cycleLeader` in `ui/deck-builder.js`)
with its ability written out below it, and 3 more of the reference's live stats (Units, Specials, Total Unit
Card Strength) using the reference's own icon files (`assets/icons/deck_stats_*.png` - copied in on request).
Also **removed the save/load/delete UI** (your call: no database, probably not worth building yet) - the middle
column is now just Leader -> Stats -> Play, matching the reference's own sparse center column once its premade-
deck links (which don't apply here - no accounts, no file import/export) are set aside. The stat icons are also
bigger than the first attempt (`.stat-value` background-size 16px -> 26px).

## The reference's layout, factions, and the picker (2026-11-04, evening)

You sent a screenshot of the reference's deck screen and asked for the same design, with only **Change Faction**
from its row of options (no Select/Upload/Download deck, no opponent deck, no Statistics or Codex links). This is
the current version; the passes above are its history.

**What's on the screen** (`index.html` `#deck-builder-screen`, `css/deck-builder.css`):

```
 Card Collection        [shield] Faction name         Cards in Deck
                        Faction perk text
                         Change Faction
 [card][card][card]         Leader           [card][card][card]
 [card][card][card]         [leader]         [card][card][card]
 [card]  ...  (scrolls)     stats            ...  (scrolls)
                          [Start game]
```

- The layout is a **CSS grid** inside the 16:9 frame: a header row across the top, then 3 columns (collection,
  the middle, your deck). The reference places each piece with hand-tuned `%`/`vw` positions; the grid gives the
  same picture and doesn't break when a name gets longer. No panel boxes any more, like the reference: just the
  cards (3 across, 180 x 258) and a thin dark scrollbar.
- The stats are stacked like the reference's: label, then its icon and number. Units show `25 / 22` only while
  under the minimum (red), then just the number; specials always show `x / 10`.
- **Play** is now **Start game**, at the bottom of the middle column.

**Factions** (`core/factions.js`, new): the 4 from your notes, each with a `name` and a one-line `description`
("Faction perk: coming soon." until you write the perks). Renamed on 2026-11-08 to Old Mesopotamia
(`mesopotamia`), Arabs (`arabs`), Monsters (`monsters`) and Kurds (`kurds`). A card belongs to a faction through
its `faction` field in `cards.js` (`faction: "monsters"`), or to `"neutral"`, which every faction can use. Every card and both leaders are still neutral, so every faction sees the same collection for now.
- The collection shows **this faction's cards and the neutral ones** (`fits(id)` in `ui/deck-builder.js`).
- Changing faction keeps every neutral card in your deck; cards (and a leader) of another faction leave it.
- `checkDeck` (`core/deck.js`) also checks it: a deck with a faction can't hold another faction's card or leader.
  `DEFAULT_DECK` has no faction, so it isn't checked for this. `core/create-card.js` checks, when the game loads,
  that every card's `faction` is `"neutral"` or an id in `factions.js`.
- The shield is a **placeholder drawn in code** (gold, with the faction's first letter), since there's no picture
  yet. A picture can replace it with one CSS line (see `.faction-shield` in `css/picker.css`).
- The deck is named after its faction, so the board shows "Arab" under your name instead of "Default deck".

**The picker** (`ui/picker.js` + `css/picker.css`, new), like the reference's carousel:
- **Change Faction** opens it with every faction; **clicking the leader** opens it with every leader you can choose
  (the leader has no ‹ › arrows any more).
- 5 places in a row: the middle one big with a gold glow, the 2 on each side smaller and dimmer. Under it, what
  the middle one is (a leader's ability, a faction's perk).
- Click a side one, or ← → or the wheel, to bring it to the middle (`card` sound). Click the middle one, or Enter,
  to choose it. Click the dark background, or Esc, to close without choosing (`discard` sound). It opens with the
  `explaining` sound.
- It doesn't know what it shows: the deck builder hands it the list, how to draw each one (`render`), the words
  under it (`describe`) and what happens on a pick (`onPick`). So it can choose other things later (a deck, a card
  to revive) without changing it.

**Removed, as you asked:**
- The links at the top of the page (how to play, codex, deck builder): the mode screen (Single player,
  Multiplayer, Codex, ...) will come before this one later.
- The decoration around the game frame (`css/frame-design.css`, the carved screen in the side bars): its line in
  `index.html` is gone, so the bars around the 16:9 frame are plain black again. The file itself is still in
  `css/`, unused; put the line back to bring it back, or delete the file.
- "← Back to board" and the "Deck Builder" title (the faction name is the title now).
- Since the top link was the only way back here after a match, **the end screen has a "Change deck" button** next
  to "Play again".

## A fixed collection (2026-11-04, later the same day)

Before this, a collection card could be clicked forever: every click added one more copy, so the deck had no
limit per card. Now **you own a fixed number of each card**, and the deck builder only moves copies around:

- The number is the `count` field of each card in `core/cards.js` (for example `swordsman: { ... count: 3 }`).
  Leaders leave it empty (`""`), since they never go in the deck. To give a card more or fewer copies, change
  that one number. The numbers in there now are samples, chosen so the default deck still fits.
- **The number at the bottom of each card**, under its name: in the collection it's how many copies are
  **left** (`count` minus the copies in your deck); in your deck it's how many copies are **in** it. The two
  always add up to `count`. Clicking a card moves one copy from one side to the other.
- When every copy is in your deck, the card **disappears from the collection** (`el.hidden = true` in
  `updateBankCard`), the same way a card leaves the deck panel at 0 copies. Take one copy back out of your deck and
  it reappears in its old place, with `x1`. (Only hidden, not deleted: the element stays in the page, ready to
  come back, so the collection never has to be rebuilt.)
- The right-click card view skips hidden cards (`ui/card-view.js`), so ← → in the collection only go through the
  cards you can actually see.

**Sounds** (the same ones the reference's deck builder uses, `ui/audio.js`):

| When | Sound |
|---|---|
| The mouse goes onto a card (collection, your deck, the leader) | `card` |
| A copy goes from the collection into your deck | `menu_buy` |
| A copy goes from your deck back to the collection | `discard` |
| The leader's ‹ › arrows | `card` |
| Right-click a card (the card view opens) | `explaining` (already there) |

The hover sound is the same `setupHoverSound` the board uses for your hand: it plays when the *mouse moves* onto a
new card, so a card sliding under a mouse that isn't moving (after another card disappears) stays quiet.
`menu_buy.mp3` and `discard.mp3` are byte-for-byte copies from the reference's `sfx/` folder, like the other 10.
To use your own, replace the file and keep its name.

The rule lives in two places, on purpose:
- **`checkDeck` in `core/deck.js`** is the real rule: a deck with more copies than you own ("it has 4
  Swordsman cards, but you only own 3") can't start a match. The engine runs it before every match, so this
  also holds online later, where the screen can't be trusted.
- **`addToDeck` in `ui/deck-builder.js`** just doesn't move a copy you don't have (`copiesLeft(id)`), so the
  deck builder can never build a deck that Play would refuse.
- `core/create-card.js` also checks, when the game loads, that every unit and special card has a whole number
  in `count`; a mistake shows in the Console (F12) like the other card checks.

How the panel code changed: the collection used to remember only each card's badge (`bankBadges`); it now
remembers each card's element (`bankCards`), because a click changes two things on it: the number, and whether
it's shown. `updateBankCard(id)` does both, and it's the only place that writes them.

## The screen system (new)

Before today, `index.html` had exactly one screen (`#board-screen`) and `main.js` jumped straight into a match.
`js/ui/screens.js` adds `showScreen(id)`: it hides every `.screen` element and shows the one you asked for.
`#deck-builder-screen` is the second screen to use it, and now the first thing you see - `main.js` no longer
calls `startMatch()` on load; it only shows the deck builder. (Open `index.html?hotseat` or `?sandstorm` to skip
straight to the board with the default deck, like before - the fast loop for testing the board itself.)

## The three files

- **`core/deck.js`** (already existed): the rules. `MIN_UNITS`, `MAX_SPECIALS`, `checkDeck(deckList)`,
  `DEFAULT_DECK`. Nothing here changed except `DEFAULT_DECK`'s weather-card counts (bumped for testing).
- **`core/deck-manager.js`** (new, currently unused): save/load decks in `localStorage` (key `"aom-decks"`), as
  `{ "deck name": { name, leader, cards }, ... }` - `loadDecks`, `saveDeck`, `deleteDeck`. The UI for this was
  removed the same day (below) - you said no database means it's probably not worth building yet. The file is
  left in place, ready to wire back into `ui/deck-builder.js` later, since it's small, correct, and has no idea
  a screen exists either way.
- **`ui/deck-builder.js`** (new): renders the screen and reacts to clicks. It never checks deck legality
  itself - it calls `checkDeck` from `core/deck.js` and shows whatever problems come back.

## The core mechanic: one card, rendered once

The collection panel (`#deck-builder-bank`) renders every card in `cards.js` (except leaders) **exactly once**,
each with an empty count badge in its corner. Clicking a card doesn't add a new card element - it raises that
card's count in `draft` (the deck being edited: `{ cardId: copies }`) and rewrites the existing badge's text.
This is the reference's trick: a `Map` from card id to its badge element (`bankBadges`) means a click only
touches one small piece of DOM, never re-renders the whole panel.

```
click a collection card -> addToDeck(id): draft[id]++, update its badge, refresh()
click a deck-panel card  -> removeFromDeck(id): draft[id]--, update its badge, refresh()
```

`refresh()` is the one place that re-renders the right-hand deck panel (from `draft`, skipping anything at 0
copies) and the stats line (`Units: x / 22 min`, `Specials: x / 10 max`, turning red via the `.bad` CSS class
when a rule is broken). It runs after every click, so the numbers are always live - but like the reference,
nothing stops you from clicking past a limit; it only blocks you when you hit Play.

## Starting a match from a deck

`ui/match-flow.js`'s `startMatch` used to take no arguments and always build both players from `DEFAULT_DECK`.
It now takes an optional `playerDeck`:

```js
export async function startMatch(playerDeck) {
	if (playerDeck) currentDeck = playerDeck;
	...
	p1: { name: names.p1, deck: currentDeck },
	p2: { name: names.p2, deck: DEFAULT_DECK },
```

`currentDeck` is remembered at module level, defaulting to `DEFAULT_DECK`. So:
- The deck builder's **Start game** button calls `startMatch(deckList)` with your edited deck.
- The end screen's **Play again** calls `startMatch()` with nothing, which just reuses whichever deck you
  played last - it doesn't need to know the deck builder exists.
- The `?hotseat`/`?sandstorm` shortcuts call `startMatch()` with nothing too, so they still get `DEFAULT_DECK`,
  unchanged from before.

The opponent (the AI, or Player 2 in hot-seat) always plays `DEFAULT_DECK` for now - only your own deck is
choosable, since the AI doesn't have its own deck-building logic yet.

## Factions

Built 2026-11-04 (evening): see "The reference's layout, factions, and the picker" at the top.

## Multiplayer readiness (not built, on purpose)

Nothing multiplayer-specific was added - you asked to keep single player the only thing that actually works
today. Two things were done so multiplayer doesn't need a rewrite later, though:
- `startMatch(playerDeck)` already takes "your deck" as data instead of hardcoding `DEFAULT_DECK`, so a lobby
  can eventually pass in whichever deck each of the two real players chose.
- Saved decks are a plain, JSON-serializable object (`core/deck-manager.js`), the same shape Firestore would
  store - swapping `localStorage` for Firestore calls later changes `loadDecks`/`saveDeck`/`deleteDeck` only,
  nothing that calls them.

## Known rough edges

- ~~A deck that breaks a rule still uses the browser's `alert()` box~~ Fixed 2026-11-08: see "The warning box"
  below.
- ~~No per-card "copies owned" limit (your decision, 2026-11-03)~~ Changed 2026-11-04: each card now has a
  fixed number of copies you own (see "A fixed collection" above).
- Only 2 leaders exist so far (both neutral), so the leader picker shows just 2.
- Stats now match the reference's 4 (Total cards, Units, Specials, Total Unit Card Strength) with its own icons
  (`assets/icons/deck_stats_*.png`, copied from the reference on request - small gold UI glyphs, not character
  art, but still reference-sourced; flag this before publishing like `boardvd.jpg`). A 5th, Hero Cards, is
  pending - no "hero" card type exists yet (`docs/rules.md` section 3 is still blank).
- The factions' names come from your notes and their perks are placeholders; their real design (a one-line idea
  and a perk each) still goes in `docs/rules.md` section 8, then into `core/factions.js`.

## The warning box (2026-11-08)

**What you saw before:** pressing Start game with a deck that breaks a rule (for example 21 units) showed a box
from the browser that started with **"127.0.0.1:5500 says"**. That wasn't an error. `127.0.0.1` means "this
computer", and `5500` is the port (the door number) Live Server uses to serve the game. The browser puts the
site's address on top of every `alert()` box, so nobody can fake a message from another site. Online it would say
the game's web address instead.

**Why it was replaced:** it looks like a web page, not a game, and browsers leave fullscreen when an `alert()`
box opens, which would throw the player out of the game once the Title screen turns fullscreen on.

**How it works now** (`js/ui/warning.js`, the box in `index.html`, the look in `css/match.css`):
1. `onStart()` in `js/ui/deck-builder.js` asks `checkDeck()` (`js/core/deck.js`) for the deck's problems, a list
   of sentences like "it needs at least 22 unit cards (it has 21)". An empty list means the deck is fine.
2. If the list isn't empty, it calls `showWarning(title, lines)`: the title "Your deck isn't ready yet" and one
   line per problem (with a capital letter). The match doesn't start.
3. The box uses the same dark `.overlay` as the coin toss and the end screen, on top of everything (z-index 110).
4. It closes with **OK**, **Enter**, **Esc**, or a click on the dark background. A click on the text keeps it open.
   Enter is stopped from also "clicking" Start game again (the button still has the keyboard focus), the same
   trick as the picker.

`showWarning` works from any screen, so other parts of the game can use it later (for example "Couldn't connect"
in multiplayer). It has no sound; the reference plays a `warning` sound here, if you want one later.

Tested in headless Chrome: a legal deck starts the match with no box; 21 units shows the box with the right line
and keeps you in the deck builder; OK, Enter, Esc and the background all close it; a click on its title doesn't;
the browser's `alert()` is never called; changing the faction still works; no errors in the Console.
