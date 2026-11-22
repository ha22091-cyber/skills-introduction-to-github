# Game rules

<!--
  This is the blueprint for the whole game. The engine, the AI and the codex are all built from it.
  Write in your own words. Short sentences and bullet points are fine. Answer the questions under each
  heading, then delete the question comments. If you're unsure about something, write "TBD" and keep going.
-->

## 1. The goal of the game
<!-- In one or two sentences: how does a player win a match? -->

## 2. The board
<!--
  How many rows does each player have? What is each row called (themed names are welcome)?
  Which kinds of cards go in which row?
-->

## 3. Cards
<!--
  What types of cards are there? (e.g. units, heroes, special cards, leaders)
  What does every card have? (name, power, row, faction, ability, ...)
  Are some cards immune to abilities?
-->

## 4. Starting a match
**The deck**
- A player builds their deck from all the cards they own. There is no largest deck size.
- You own a fixed number of copies of each card. A deck can't hold more copies of a card than you own.
- A deck needs **at least 22 unit cards**.
- A deck can have **at most 10 special cards** (horns, weather).
- The leader is not part of the deck. It has its own slot.
- A deck that breaks these rules can't start a match.

**The coin toss**
- At the start, both hands are empty.
- Player 1 calls heads or tails. The coin is tossed.
- Whoever called it right goes first in round 1. (If Player 1 called it wrong, Player 2 goes first.)

**The starting hand**
- After the coin toss, each player gets the top **10 cards** of their shuffled deck.

**The redraw**
- Each player may swap **up to 2 cards** from their starting hand. They can also swap none.
- A swap: you take the top card of your deck first, then the old card goes back into the deck at a random place.
  So you never get the same card straight back.
- You can only swap while your deck still has cards.
- When both players are done, round 1 starts.

## 5. A turn
- On your turn you do exactly **one** thing: play one card from your hand, **or** pass.
- Then it is the other player's turn.
- If the other player has passed, you keep playing until you pass too.
- If your turn comes and you have no cards left, you pass automatically.
- (Leaders, milestone 2: using your leader will also take your turn.)

## 6. Passing and ending a round
**Passing**
- Passing means you are done for this round. You can't play again until the next round.
- The other player can keep playing as many turns as they want, until they pass too.

**The end of a round**
- The round ends when both players have passed.
- Each player adds up the power of all their cards on the board. The higher total wins the round.
- The loser of the round loses 1 life.
- **A tie: both players lose 1 life.**

**After the round**
- Every card on a row goes to the discard pile on **that side of the board**.
  (So a spy goes to the discard pile of the player it was spying on.)
- Horns go to the discard pile too. Weather cards go to the discard pile of the player who played them.
- Nobody draws new cards. The cards you used are gone for the rest of the match.
- A card of the opponent's hand you were shown (Reveal, the Genie's wish for sight) stays face up for you as long
  as they hold it, also in the next rounds. (Until 2026-11-15, Reveal showed the whole hand until the round ended.)

**Who starts the next round**
- The winner of the round starts the next round.
- After a tie: the player who did **not** start the last round starts.

## 7. Winning the match
- Each player starts with **2 lives**.
- When a player has no lives left, the match is over and the other player wins.
- Usually that means winning 2 rounds. But a tie costs both players a life, so 1 win and 1 tie is also enough.
- A match has at most 3 rounds.
- If both players lose their last life at the same time (a tie in the last round), the match is a **draw**.
- A player can **give up** at any time. They lose the match right away.

## 8. Factions
Four factions (2026-11-08). A card's `faction` field in `game/js/core/cards.js` uses the id.

| Faction | id | Idea | Perk |
|---|---|---|---|
| Old Mesopotamia | `mesopotamia` | | |
| Arabs | `arabs` | | |
| Monsters | `monsters` | | |
| Kurds | `kurds` | | |

**Neutral cards** (`faction: "neutral"`) belong to no faction: every faction's deck can use them.
A deck holds its own faction's cards and neutral cards, never another faction's.

<!-- Still to write for each faction: a one-line idea and its passive perk, if any. -->

## 9. Leaders
<!-- What can a leader do? How many times per match? -->

## 10. Abilities
<!--
  One line per ability: Name: what it does, exactly. Be precise; the code will follow this text word for word.
  Your ideas so far: call related cards from the deck, revive a card from the discard pile, a spy that goes to the
  opponent's side and draws you 2 cards, view the opponent's hand, take a card from the opponent's deck.
  Give each one a name that fits the theme.
-->

| Ability | What it does |
|---------|--------------|
|         |              |
