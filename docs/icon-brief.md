# Icon brief: Age of Mythology (for Claude with Blender)

You are making card icons for **Age of Mythology**, a browser card game (a row-based card battler, best of 3 rounds)
built for a university course. Theme: **Arab culture and Mesopotamian mythology** (genies, ghouls, the Old Man of
the Sea, Assyrian soldiers, ziggurats, lapis and gold). The user's Blender usage is limited: work in batches, reuse
one template, and do the "Priority A" list first.

## What an icon is in this game
Every card shows small round icons on a ribbon at its left edge: the card's **row**, its **ability**, and on special
cards one bigger icon where a unit's power would be. They are shown **tiny**: about **21 px** wide on the board,
70 px in the big card view. So each icon must be readable at 21 px.

The shape to follow (the style the game already uses, but **draw everything new; don't copy any existing game's
icons, especially not The Witcher's / Gwent's**):
- a **round medallion**: a metal **rim** (bevelled, slightly 3D) around a flat **disc**
- **one bold symbol** in the middle, dark on a light disc (or light on a dark one), thick strokes, no thin lines,
  no text, no tiny details, nothing touching the rim
- the same light for all icons (from the top left), the same rim, the same size

## Style for our set
| Category | Disc | Symbol | Rim |
|---|---|---|---|
| **Row icons** (where a unit goes) | warm amber / orange `#e8902a` → `#c86a14` | near-black `#1a120a` | bronze-gold |
| **Unit abilities** | parchment / cream `#f3e3bd` | near-black `#1a120a` | bronze-gold |
| **Special cards** (no row, the ability is the whole card) | parchment `#f3e3bd` with a thin **lapis-blue** inner ring `#1f4fa0` | near-black | bronze-gold, a little thicker |

Rim colors: gold `#e9c46a`, bronze `#c9a45c` → `#8a5e1c` in the shadows. Flavor: hammered bronze, a few small
rivets or a fine Mesopotamian rosette pattern on the rim are welcome *if they stay subtle at 21 px*.
No religious symbols in the icons. Keep the symbol simple enough that it reads as a silhouette.

## Technical
- **PNG, transparent background, 256 × 256 px**, the medallion centered and filling about 96% of the square.
- One `.blend` template: a cylinder with a bevelled rim + a disc + an empty slot for the symbol (an extruded curve
  or a simple low mesh), an **orthographic camera looking straight down**, Film > **Transparent**, Eevee, the same
  lights for all. For each icon, only swap the symbol and the disc color. Save the template so later icons reuse it.
- **File names exactly as in the lists below** (small letters, `_`, `.png`).

## Priority A: icons the game doesn't have yet (it shows an emoji placeholder now)
| File | For | Idea for the symbol |
|---|---|---|
| `special_wish.png` | **Genie** (special card): make a wish, pay by sacrificing your own units | a brass oil lamp with a curl of smoke rising from its spout |
| `special_lure.png` | **Majnoon** (special card, "Lured Away"): the opponent's weakest soldier goes mad and walks over to your side | a tall hooded figure beckoning with a long hand, or a spiral pulling a small figure toward it |
| `ability_burden.png` | **The Old Man of the Sea** (unit): he climbs on an enemy's back and squeezes it every turn | a bent figure carrying a smaller figure on its back |
| `ability_possess.png` | **Possessed** (unit, Monsters): steals half of an enemy unit's power | a figure with a dark shadow-twin pulling a wisp out of it |
| `ability_reveal.png` | **Reveal** (leader): see one card of the opponent's hand | a fan of three cards, the middle one showing an eye |
| `ability_steal.png` | **Steal** (leader): take the top card of the opponent's deck | a hand lifting one card off a small stack |
| `weather_sunstroke.png` | **Sunstroke** (special, weather on the close row) | a blazing sun with wavy heat lines below it |
| `gm_crown.png` | the **Game Master** button (a special account) | a simple crown with three points and one gem |

## Priority B: our own versions to replace borrowed icons (needed before the game is published online)
Rows (amber disc):
| File | For | Idea |
|---|---|---|
| `row_close.png` | close-combat row | a curved sword (scimitar) |
| `row_ranged.png` | ranged row | a recurve bow with an arrow |
| `row_siege.png` | siege row | a wooden catapult / trebuchet |
| `row_agile.png` | Agile units (close OR ranged) | the scimitar and the bow crossed |

Unit abilities (parchment disc):
| File | For | Idea |
|---|---|---|
| `ability_summon.png` | Summon: plays every card of its group | three standing figures side by side |
| `ability_resurrection.png` | Resurrection: brings a unit back from the discard pile | a figure rising from a flame or from sand |
| `ability_spy.png` | Spy: goes to the enemy's side, draws you 2 cards | two eyes looking out from a face veil |
| `ability_buff.png` | Buff: the other units in its row +1 | a war drum |
| `ability_bond.png` | Bond: same-group cards in a row multiply | two clasped hands |
| `ability_avenger.png` | Avenger: when it leaves, another card takes its place | a cracking egg with a flame (the Anqa bird) |
| `ability_shapeshift.png` | Shapeshifter: waits to be activated, then turns into its true form | a face, half human, half ghoul |
| `ability_agile.png` | Agile: choose close or ranged | two curved arrows going opposite ways |

Special cards (parchment disc, lapis ring):
| File | For | Idea |
|---|---|---|
| `special_horn.png` | War Horn: doubles a row | a curved war horn |
| `weather_rain.png` | Rain (siege row weather) | three slanted raindrops |
| `weather_sandstorm.png` | Sandstorm (ranged row weather) | swirling lines of sand |
| `special_scorch.png` | Scorch: the strongest unit burns | a single tall flame |
| `special_clear.png` | Clear Weather | a sun breaking through a cloud |
| `special_water_of_life.png` | Water of Life: activates every waiting card in a row | a glowing water drop with a small green sprout |
| `special_tablet.png` | Tablet of Destinies: activates one waiting card | a clay tablet with wedge-shaped (cuneiform) marks |

(The last two already have simple hand-drawn versions; a Blender version would match the set.)

## Deliver
- The PNGs, named exactly as above, ready for the folder `game/assets/icons/`.
- One preview sheet with all of them side by side, also shrunk to 21 px, to check they still read.
- Keep the `.blend` template.
The user then gives the files to Claude Code, which plugs them into the game (`js/ui/card-factory.js`).
