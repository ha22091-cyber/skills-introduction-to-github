// THE CARDS' STORIES, for the codex (js/ui/codex.js). Click a card in the codex and its story shows in the right panel.
// The game itself doesn't need this file: it's only for reading, like a small encyclopedia.
//
// Every story is a block, found by the CARD'S ID (the name on the left in cards.js, like old_man_of_the_sea).
// The fields:
//   who     one line: who or what this is
//   from    where the story comes from: the mythology, the book, or "History"
//   story   the tale itself, a short paragraph
//   fact    one surprising thing to remember ("Did you know?")
//   source  where to read more
// A card with no block here shows "No story written yet" in the codex.
// TO ADD A STORY: copy a block, change the id on the left to your card's id, write the five fields.
//
// Some blocks are for cards that don't exist yet (Gilgamesh, the Lamassu, Shahmaran...): the codex shows them on its
// SAMPLE cards. When you make the real card with the same id, it gets its story for free.

export const LORE = {
	// ---------- NEUTRAL ----------
	swordsman: {
		who: "A professional foot soldier, the backbone of every army between the two rivers.",
		from: "History",
		story: "The first swords of Mesopotamia were bronze sickle-swords, curved like a farmer's blade, carried by Sumerian and Assyrian kings in their statues and reliefs. Iron came later and changed everything: the Assyrian army of the 9th century BC was among the first to arm thousands of men with iron.",
		fact: "Swords forged in the Islamic world from crucible steel became famous in Europe as 'Damascus' blades, known for the wavy pattern in the metal.",
		source: "The British Museum's Assyrian galleries (reliefs from Nimrud and Nineveh).",
	},
	camel_rider: {
		who: "An Arab warrior riding a camel, the animal that opened the desert.",
		from: "History · Arabia and Assyria",
		story: "The camel was tamed in Arabia around 1000 BC. With it, tribes could cross sands that no horse could survive. Assyrian kings fought these riders: reliefs from Ashurbanipal's palace at Nineveh show Arab warriors, two to a camel, fleeing from Assyrian horsemen.",
		fact: "Assyrian records name Arab queens, such as Zabibe and Samsi, who paid tribute in camels to the Assyrian king.",
		source: "Ashurbanipal's 'Arab campaign' reliefs, British Museum.",
	},
	archer: {
		who: "A bowman, the soldier who wins a battle before the armies meet.",
		from: "History · Akkad",
		story: "The composite bow, made of wood, horn and sinew glued together, was small and powerful. On the Victory Stele of Naram-Sin (around 2250 BC), the Akkadian king climbs a mountain holding his bow, his enemies falling before him. It is one of the oldest pictures of a king as an archer.",
		fact: "The stele was carried off as war booty to Susa in Iran a thousand years later. Today it is in the Louvre, in Paris.",
		source: "The Victory Stele of Naram-Sin, Louvre Museum.",
	},
	roc: {
		who: "A bird so huge it carries elephants in its claws.",
		from: "Arabian and Persian folklore · Thousand and One Nights",
		story: "On his second voyage, Sindbad the Sailor is left on an island and finds a white dome with no door. It is the Roc's egg. When the bird lands, Sindbad ties himself to its leg with his turban and is carried to a valley of diamonds. On his fifth voyage, his shipmates break a Roc's egg, and the parent birds sink their ship with boulders.",
		fact: "Some historians think the legend grew from the eggs of Madagascar's elephant bird, which were bigger than an ostrich egg several times over.",
		source: "The Thousand and One Nights: the second and fifth voyages of Sindbad.",
	},
	catapult: {
		who: "A war machine that throws stones over walls.",
		from: "History",
		story: "The Assyrians took cities with battering rams and siege ramps, not catapults. Throwing machines came later from the Greek world. In the Islamic era the great counterweight trebuchet, the manjaniq, became the king of sieges. In 1258 the Mongols of Hulagu Khan used siege engines to break the walls of Baghdad and end the Abbasid caliphate.",
		fact: "The Arabic word manjaniq comes from the Greek 'manganon', meaning a machine of war.",
		source: "Histories of the Mongol siege of Baghdad (1258).",
	},
	ifrit: {
		who: "A mighty jinn of fire, stronger and more dangerous than most of its kind.",
		from: "Arabian folklore · Quran · Thousand and One Nights",
		story: "When King Solomon asked who could bring him the throne of the Queen of Sheba, 'an ifrit of the jinn' offered to fetch it before Solomon could rise from his seat. In the Nights, ifrits are giants of smoke and flame, often cruel, who can be trapped in bottles, bound by rings or tricked by clever humans.",
		fact: "The word ifrit appears only once in the Quran, in that story of Solomon (chapter 27, verse 39).",
		source: "The Quran 27:39; the Thousand and One Nights.",
	},
	desert_stranger: {
		who: "A lost traveller in the desert. Or is he?",
		from: "Pre-Islamic Arabian folklore · the ghul",
		story: "Caravans told of the ghul, a creature of the empty desert that takes the shape of a traveller, a friend or an animal. It calls out to people at night, leads them off the road, and devours them once they are lost. The wise traveller never answers a voice in the dark.",
		fact: "An old saying warns: strike a ghul only once. A second blow brings it back to life.",
		source: "Arabian folklore; the Thousand and One Nights.",
	},
	ghoul_unveiled: {
		who: "The Desert Stranger's true form: a ghul.",
		from: "Pre-Islamic Arabian folklore",
		story: "Under the disguise, the ghul is a hungry shape-shifter that haunts ruins and graveyards. Arab poets of the time before Islam boasted of meeting ghuls alone in the desert, to show how brave they were.",
		fact: "The English word 'ghoul' comes from the Arabic ghul. It entered English in 1786, in William Beckford's novel Vathek.",
		source: "The poems of Ta'abbata Sharran, a pre-Islamic poet who claimed he fought a ghul.",
	},
	genie: {
		who: "A jinn: a being made of smokeless fire, invisible to humans.",
		from: "Arabian folklore · Quran · Thousand and One Nights",
		story: "Arabs believed in the jinn long before Islam: spirits of the desert, of ruins and of wells, who can be kind, mischievous or wicked. The Quran says they were created from 'a smokeless flame of fire', and that they live, marry and believe like people. In the Nights, a jinn trapped in a lamp or a ring must serve whoever holds it.",
		fact: "The famous three wishes are a European idea. In the story of Aladdin, the genie of the lamp has no limit at all.",
		source: "The Quran 55:15; 'Aladdin', added to the Nights by the Frenchman Antoine Galland, who heard it in 1709 from a Syrian storyteller, Hanna Diyab.",
	},
	majnoon: {
		who: "The madman: in Arabic, majnun, 'touched by the jinn'.",
		from: "Arabic language and belief · Mesopotamian medicine",
		story: "In Arabic, the word for a madman is majnun, which means 'touched by the jinn'. It comes from the same root as jinn, the hidden spirits of fire and smokeless flame. People believed madness was not an illness of the mind but a jinn living inside a person, speaking through them and laughing with them. The idea is far older than Arabic. In ancient Mesopotamia, healers blamed sudden madness on 'the hand of a ghost' or on demons called utukku, and drove them out with chants and spells written on clay tablets.",
		fact: "Even poets were thought to be guided by jinn from the valley of Abqar. That's where the word abqari (genius) comes from, because the line between genius and madness was a jinn.",
		source: "Lane's Arabic-English Lexicon (the roots j-n-n and 'abqar); the Babylonian Diagnostic Handbook and the Udug-hul incantations against the utukku.",
	},
	water_of_life: {
		who: "The water that brings the dead back to life.",
		from: "Sumerian myth · Inanna's descent",
		story: "The goddess Inanna went down to the underworld, and her sister Ereshkigal, the queen of the dead, turned her into a corpse hanging on a hook. The wise god Enki made two tiny beings from the dirt under his fingernails. They slipped into the underworld, sprinkled the food of life and the water of life on Inanna, and she rose again.",
		fact: "Later, in the Islamic world, the green-robed sage al-Khidr is said to have found the Water of Life that Alexander the Great searched for and missed.",
		source: "'Inanna's Descent to the Netherworld' (Sumerian, around 1900 BC).",
	},
	tablet_of_destinies: {
		who: "A clay tablet that gives its owner rule over the universe.",
		from: "Babylonian myth · Enuma Elish",
		story: "In the Babylonian creation story, the sea goddess Tiamat gives the Tablet of Destinies to her champion Kingu and sends him to war against the gods. The young god Marduk kills Tiamat, splits her body to make the sky and the earth, and takes the Tablet from Kingu. With it, he becomes king of the gods.",
		fact: "In another myth, the lion-headed bird Anzu steals the Tablet from the god Enlil, and the warrior god Ninurta has to win it back.",
		source: "'Enuma Elish', Tablets I and IV; the Myth of Anzu.",
	},
	clear_weather: {
		who: "The sun breaking through: the light of Shamash.",
		from: "Mesopotamian religion",
		story: "Shamash (called Utu by the Sumerians) was the sun god, and also the god of justice, because the sun sees everything that happens under it. Every morning he came out of the mountains of the east and crossed the sky in his chariot. Storms and darkness were the work of other gods. When Shamash returned, truth returned with him.",
		fact: "At the top of Hammurabi's law stele, the king stands before Shamash, who gives him the right to make laws.",
		source: "The Code of Hammurabi stele (around 1754 BC), Louvre Museum.",
	},
	decoy: {
		who: "A dummy soldier made of straw and an old helmet.",
		from: "History · the art of war",
		story: "Every army of the ancient world used tricks to look bigger than it was. Later Arab historians tell how the general Khalid ibn al-Walid, at the battle of Mu'tah (629), changed the places of his units at night and sent a group to ride in at dawn raising dust, so the enemy believed fresh troops had arrived.",
		fact: "The Arabic word for a ruse of war, 'khud'a', comes from a famous saying: 'War is deception'.",
		source: "Al-Waqidi's 'Kitab al-Maghazi' (8th century).",
	},
	sandstorm: {
		who: "A wall of sand that swallows armies.",
		from: "History and legend",
		story: "Iraq knows the shamal, the hot northwest wind of summer that lifts sand and dust for days. The Greek historian Herodotus tells that the Persian king Cambyses sent an army of 50,000 men across the Egyptian desert around 525 BC. A sandstorm buried them, and they were never seen again.",
		fact: "Explorers are still searching for Cambyses' lost army today.",
		source: "Herodotus, 'Histories', Book III.",
	},
	rain: {
		who: "The rain and storm of Adad, the thunder god.",
		from: "Mesopotamian religion",
		story: "Adad (Ishkur to the Sumerians) rode the storm clouds and threw lightning. In the north, where farmers lived on rain, he brought life. He also brought destruction: in the Epic of Gilgamesh, when the gods send the great flood, 'Adad thundered inside the black cloud' as the waters rose for six days and seven nights.",
		fact: "The Babylonian flood story is very similar to the story of Noah, and it was written down centuries earlier.",
		source: "The Epic of Gilgamesh, Tablet XI.",
	},
	scheherazade: {
		who: "The storyteller who saved her own life with stories.",
		from: "Thousand and One Nights",
		story: "King Shahryar married a new bride every night and had her killed at dawn. Scheherazade, the clever daughter of his vizier, offered to marry him. Every night she told him a story and stopped at the most exciting moment, so he let her live one more day to hear the end. After a thousand and one nights, the king had changed his heart.",
		fact: "The collection grew from a lost Persian book, 'A Thousand Tales', and many of its stories were set in Abbasid Baghdad, in the time of Caliph Harun al-Rashid.",
		source: "The Thousand and One Nights (the frame story).",
	},
	shahryar: {
		who: "The king who trusted no one.",
		from: "Thousand and One Nights",
		story: "Shahryar, a Persian king, discovered that his wife had betrayed him. In his anger he swore that no woman would ever betray him again: he married a new bride each night and had her executed the next morning. Only Scheherazade's stories could end the killing and teach him to be just again.",
		fact: "His brother, Shah Zaman, was also betrayed, and his story is the very first tale of the whole book.",
		source: "The Thousand and One Nights (the frame story).",
	},

	// ---------- OLD MESOPOTAMIA ----------
	AssyrinSpearman: {
		who: "A spearman of the Neo-Assyrian army, the first great standing army in history.",
		from: "History · Assyria (911–609 BC)",
		story: "King Tiglath-Pileser III turned Assyria's farmers into a professional army that fought all year. The spearman was its wall: a pointed helmet, a coat of bronze or iron scales, a large round shield and a long spear. Rows of these men held the line while archers and chariots did the killing.",
		fact: "Assyrian soldiers crossed rivers by floating on inflated goatskins, as shown on palace reliefs.",
		source: "Reliefs from Nimrud and Nineveh, British Museum.",
	},
	assyrian_archer: {
		who: "An Assyrian archer, fighting behind his shield-bearer.",
		from: "History · Assyria",
		story: "Assyrian archers worked in pairs. One man held a tall shield of woven reeds that covered them both, and the other shot from behind it. At the siege of Lachish in 701 BC, King Sennacherib's archers covered the soldiers pushing battering rams up the siege ramp.",
		fact: "The siege ramp of Lachish still stands today in Israel, and the reliefs of the siege are in the British Museum.",
		source: "The Lachish reliefs, from Sennacherib's palace at Nineveh.",
	},
	assyrian_horseman: {
		who: "One of the first real cavalrymen in history.",
		from: "History · Assyria",
		story: "The first Assyrian riders, in the 9th century BC, worked in pairs like a chariot without wheels: one held the reins of both horses while the other shot his bow. Over two centuries they learned to ride alone, with spear and bow, and cavalry replaced the chariot as the fastest force on the battlefield.",
		fact: "These riders had no saddles and no stirrups, only a cloth on the horse's back. Stirrups were invented much later.",
		source: "Reliefs of Ashurnasirpal II and Sennacherib, British Museum.",
	},
	gilgamesh: {
		who: "The king of Uruk, the hero of the oldest great story in the world.",
		from: "Mesopotamian myth · Epic of Gilgamesh",
		story: "Gilgamesh was two-thirds god and one-third man, and he ruled Uruk harshly until the gods made him a friend, the wild man Enkidu. Together they killed the forest guardian Humbaba and the Bull of Heaven. When Enkidu died, Gilgamesh, terrified of death, crossed the world to find the secret of eternal life. He found a plant of youth, but a snake stole it while he bathed.",
		fact: "The epic was forgotten for 2,000 years. Its tablets were dug up in the 1850s from Ashurbanipal's library at Nineveh, in today's Mosul, and first read again in 1872.",
		source: "The Epic of Gilgamesh (Standard Babylonian version, 12 tablets).",
	},
	lamassu_guardian: {
		who: "A winged bull with a man's head, the guardian of Assyrian palace gates.",
		from: "Mesopotamian religion",
		story: "The lamassu was a protective spirit. Assyrian kings carved pairs of them, taller than two men, at the doors of their palaces in Nimrud and Khorsabad, to frighten away evil and impress visitors. The human face gives wisdom, the bull's body strength, the eagle's wings speed.",
		fact: "Most lamassu have five legs: from the front you see two standing, from the side four walking.",
		source: "The lamassu of Sargon II's palace at Khorsabad (Louvre and Oriental Institute, Chicago).",
	},
	chariot_of_ur: {
		who: "A Sumerian war wagon on four solid wheels.",
		from: "History · Sumer",
		story: "Before horses came to Mesopotamia, the Sumerians harnessed onager hybrids to heavy four-wheeled wagons. A driver and a spearman rode in each one, crushing the enemy under the wheels. They are shown on the Standard of Ur, a box decorated with shell and lapis lazuli from about 2600 BC.",
		fact: "The Standard of Ur was found in the Royal Cemetery of Ur, near Nasiriyah in southern Iraq.",
		source: "The Standard of Ur, British Museum.",
	},
	temple_scribe: {
		who: "A scribe: a master of cuneiform, the first writing in the world.",
		from: "History · Sumer",
		story: "Writing was invented in Uruk around 3200 BC, first to count grain and sheep. Scribes pressed wedge-shaped marks into wet clay with a reed. Boys studied for years in the 'tablet house', copying lists and proverbs, and were beaten for mistakes. A scribe could become rich and powerful.",
		fact: "The first author known by name is a woman: Enheduanna, daughter of King Sargon of Akkad, high priestess at Ur, who wrote hymns to Inanna.",
		source: "Sumerian school texts; the hymns of Enheduanna.",
	},
	royal_archer: {
		who: "The king's own archer: the king himself, in the royal lion hunt.",
		from: "History · Assyria",
		story: "For Assyrian kings, killing lions was a royal duty: the lion stood for the wild chaos that the king had to keep away from his land. King Ashurbanipal had his lion hunts carved in stone in his palace at Nineveh, shooting arrows from his chariot and finishing lions with his sword.",
		fact: "The 'Dying Lioness' from these reliefs, with arrows in her back, is one of the most famous animal sculptures ever made.",
		source: "The Lion Hunt of Ashurbanipal reliefs, British Museum.",
	},
	siege_tower: {
		who: "A tower on wheels, pushed against the enemy's walls.",
		from: "History · Assyria",
		story: "The Assyrians were the masters of the siege. Their engineers built ramps of earth up to the walls, then pushed wheeled towers with a battering ram inside up the slope. Archers on top shot the defenders while the ram broke the bricks. Few cities could hold out.",
		fact: "Soldiers poured water on the front of the tower to stop the defenders' burning torches from setting it on fire.",
		source: "Reliefs of Ashurnasirpal II (Nimrud) and the Lachish reliefs, British Museum.",
	},
	// The Fish and its other side, the Kulullû (2026-11-28). Flip the Fish in the codex to read the Kulullû's story.
	fish: {
		who: "A carp of the two great rivers, the Tigris and the Euphrates. Or so it seems.",
		from: "Mesopotamian religion · Eridu, the city of Ea",
		story: "For the people of Mesopotamia, the sweet water under the earth was the home of a god: the Apsu, where Ea, the wise god of water and magic, lived. His city was Eridu, at the edge of the southern marshes, and fish were his creatures. Under Ea's temple at Eridu, archaeologists found thick layers of fish bones: offerings brought to him for centuries. A fish in Ea's river was never only a fish.",
		fact: "On Assyrian palace walls there are figures wearing a whole fish as a cloak, its head over their own: the apkallu, the wise fish-sages of Ea.",
		source: "The excavations of Eridu (Fuad Safar and Seton Lloyd, 1946–1949); Jeremy Black and Anthony Green, 'Gods, Demons and Symbols of Ancient Mesopotamia' (1992).",
	},
	kulullu: {
		who: "The Kulullû, the 'Fish-Man': the head, arms and body of a man, the lower body and tail of a fish.",
		from: "Babylonian myth · Enûma Eliš",
		story: "When Tiamat, the goddess of the salt sea, went to war against the young gods, she gave birth to eleven monsters to fight for her, and the Fish-Man was one of them. The god Marduk defeated her, and he set up images of her eleven monsters at the gate of the Apsu, the deep waters, so that no one would forget. The monster became a guardian: the Kulullû's image watched over the gate of Marduk's own chamber in Babylon, and clay Fish-Men smeared with bitumen were kept in houses to bring good fortune.",
		fact: "On the walls of King Sargon II's palace at Khorsabad, a Fish-Man swims in the sea beside the ships carrying cedar logs from Lebanon.",
		source: "Enûma Eliš, tablets I and V; F. A. M. Wiggermann, 'Mesopotamian Protective Spirits: The Ritual Texts' (1992); Black and Green, 'Gods, Demons and Symbols of Ancient Mesopotamia' (1992).",
	},

	// ---------- ARABS ----------
	tribal_sheikh: {
		who: "The elder and chief of an Arab tribe.",
		from: "Arabian culture",
		story: "A sheikh was not a king. He led because the tribe trusted his wisdom, generosity and courage, and he decided matters in the majlis, sitting with the men of the tribe. His tent was open to every guest: hospitality and protection of strangers were matters of honour.",
		fact: "By desert custom, a guest could stay three days without being asked who he was or why he had come.",
		source: "Classical Arabic poetry and travellers' accounts of Bedouin life.",
	},
	desert_raider: {
		who: "A Bedouin raider, quick in and quick out.",
		from: "Arabian history",
		story: "The ghazw, the raid, was part of desert life. Tribes raided each other's camels at dawn and rode away before anyone could follow. There were rules: raiders tried not to kill, because blood brought revenge that could last for generations.",
		fact: "The French and English word 'razzia' (a raid) comes from Arabic ghaziya.",
		source: "Histories of pre-Islamic Arabia.",
	},
	camel_lancer: {
		who: "A warrior who fights from the saddle of a camel.",
		from: "Arabian history",
		story: "A new saddle placed over the camel's hump, invented in northern Arabia some time before the Common Era, let riders sit high and fight with lance and sword. Camel-riding tribes now controlled the incense trade routes, and the camel even began to replace the wheel for transport across the Middle East.",
		fact: "Horses smell camels and often panic. The Persian king Cyrus is said to have put camels in front of his army to scare the Lydian cavalry.",
		source: "Richard Bulliet, 'The Camel and the Wheel'; Herodotus, Book I.",
	},
	caravan_guide: {
		who: "A guide who knows every well and every star in the desert.",
		from: "Arabian history",
		story: "Caravans carried frankincense and myrrh from Yemen to Gaza and Damascus, past Petra and Mecca. Without a guide, a caravan died of thirst. Guides read the stars, the dunes and the colour of the sand, and they sold their knowledge, sometimes to the highest bidder.",
		fact: "The Quran mentions the Quraysh caravans of 'winter and summer', to Yemen and to Syria.",
		source: "The Quran, chapter 106 (Quraysh).",
	},
	mounted_archer: {
		who: "A rider who shoots while his horse runs.",
		from: "History",
		story: "Horse archers ruled the plains of the Middle East for centuries. The Parthians, whose capital Ctesiphon stood on the Tigris near today's Baghdad, crushed a Roman army at Carrhae in 53 BC by pretending to flee and shooting backwards from the saddle. Later, Abbasid caliphs built their armies around mounted archers too.",
		fact: "The 'Parthian shot', shooting back while riding away, is probably where the English phrase 'a parting shot' comes from.",
		source: "Plutarch, 'Life of Crassus'.",
	},
	tribes_poet: {
		who: "The tribe's poet: its voice, its memory and its weapon.",
		from: "Pre-Islamic Arabian culture",
		story: "Before Islam, when a tribe gained a poet, other tribes came to congratulate it. The poet praised his people's courage and generosity and mocked their enemies, and his verses travelled faster than any rider. At the yearly fair of Ukaz, near Mecca, poets competed in front of the whole of Arabia.",
		fact: "The best of these poems, the Mu'allaqat ('the hanging ones'), were said to have been hung on the Kaaba in Mecca.",
		source: "The Mu'allaqat (6th century).",
	},

	// ---------- MONSTERS ----------
	king_of_the_jinn: {
		who: "One of the seven kings of the jinn.",
		from: "Arabic magic books and folklore",
		story: "Medieval Arabic books of magic say the jinn have seven kings, one for each day of the week. Al-Ahmar, the Red King, rules Tuesday; Maymun rules Saturday; Shamhurish rules Thursday. Magicians called them by name, with the right incense and the right hour, to command their armies of spirits.",
		fact: "The 14th-century 'Book of Wonders' (Kitab al-Bulhan), made in Baghdad, has paintings of these jinn kings. Some of this game's monster art comes from it.",
		source: "Kitab al-Bulhan, Bodleian Library, Oxford.",
	},
	red_king: {
		who: "Al-Ahmar, the Red King of the Jinn—lord of Tuesday, Mars, and smokeless fire.",
		from: "Arabic magic books and folklore · Kitab al-Bulhan",
		story: "Among the seven spirit-kings who rule the days of the week, Al-Ahmar is the fiercest: painted in crimson and flame, riding with weapons of fire and commanding legions of fiery jinn. Even sorcerers spoke his name carefully, lest his embers burn the summoner too.",
		fact: "In the 14th-century Baghdad manuscript 'Kitab al-Bulhan' (Book of Wonders), the Red King sits enthroned in scarlet, holding a severed head and a sword.",
		source: "Kitab al-Bulhan (Bodleian Library, Oxford); medieval Arabic occult treatises.",
	},
	ghoul: {
		who: "A ghul: a shape-shifting devourer of travellers.",
		from: "Pre-Islamic Arabian folklore",
		story: "The ghul lives in the empty desert and in ruins. It changes its shape, often into a woman or an animal, and calls lost travellers by name to lead them away from the road and eat them. Ghuls hunt in packs in some tales, and they are always hungry.",
		fact: "The Prophet Muhammad is reported to have said 'there is no ghul', and Muslim scholars long argued about whether ghuls really exist.",
		source: "Arabian folklore; al-Jahiz, 'Book of Animals' (9th century).",
	},
	nasnas: {
		who: "Half of a man: one eye, one arm and one leg.",
		from: "Arabian folklore",
		story: "Medieval Arab writers described the nasnas as a creature split down the middle, hopping on its one leg with surprising speed. It was said to live in Yemen and Hadramawt, and in some stories it was a punished tribe of people.",
		fact: "In one old tale, hunters in Hadramawt catch a nasnas, and it begs for its life in Arabic verse.",
		source: "Al-Mas'udi, 'Meadows of Gold'; al-Qazwini, 'Wonders of Creation'.",
	},
	silat: {
		who: "A si'la: the most cunning of the female jinn.",
		from: "Arabian folklore",
		story: "The si'la could take any face and live among humans for years. One famous story tells of a man who married a si'la without knowing. They had children, and she was a good wife, until one night she saw lightning flashing over the land of the jinn. She cried out, flew to it, and never came back.",
		fact: "The man in the story was said to be Amr ibn Yarbu' of the tribe of Tamim, and his children by her were called 'the sons of the si'la'.",
		source: "Al-Jahiz, 'Book of Animals' (9th century).",
	},
	marid: {
		who: "A marid: the proudest and most rebellious kind of jinn.",
		from: "Arabian folklore · Thousand and One Nights",
		story: "The Arabic word marid means 'rebellious', and later storytellers made the marids the strongest and wildest of the jinn, often linked to the sea. In the tale of the Fisherman and the Jinni, a fisherman nets a brass jar sealed by King Solomon. When he opens it, a giant jinni rises like smoke and swears to kill him, until the fisherman tricks it back into the jar.",
		fact: "In the story, the jinni was locked in the jar for 1,800 years and swore to kill whoever freed it.",
		source: "The Thousand and One Nights: 'The Fisherman and the Jinni'.",
	},
	bahamut: {
		who: "The giant fish that carries the whole world.",
		from: "Arabic cosmology",
		story: "Medieval Arab writers described the world as a stack: the earth rests on an angel, the angel on a rock of ruby, the rock on a great bull called Kuyuta, and the bull on Bahamut, a fish so big that all the seas of the earth would be like a grain of mustard in its nose.",
		fact: "The name probably comes from Behemoth, a giant beast of the Hebrew Bible, which travelled into Arabic stories and turned into a fish.",
		source: "Al-Qazwini, 'Wonders of Creation'; Jorge Luis Borges, 'Book of Imaginary Beings'.",
	},
	tantal_of_the_marshes: {
		who: "Al-Tantal, the tall shapeshifting spirit of the southern Iraqi marshes and palm groves.",
		from: "Iraqi and Mesopotamian folklore",
		story: "Stories from the Ahwar marshes tell of the Tantal, a towering phantom that stalks the reedbeds and narrow waterways after dark. No traveller sees the same creature twice: it stretches taller than the date palms, wears horns of tangled reeds, or mimics a beast or stranger to lure people off the safe path.",
		fact: "Across southern Iraq, elders still say a Tantal changes shape the moment you blink—only by keeping your eyes steady and never answering its call do you make it home.",
		source: "Iraqi marsh folklore (al-Ahwar oral tales); Abd al-Razzaq al-Hasani's accounts of Iraqi popular beliefs.",
	},
	al_saluwa: {
		who: "Al-Sa'luwa (السعلوة), a shapeshifting she-demon of deserts, ruins, and riverbanks.",
		from: "Arabian and Iraqi folklore",
		story: "Older Arabic writers described the sa'luwa as a cunning female ghoul that haunts desolate places and graveyards, changing her shape to lure lone travellers off the road. In Iraqi tales she appears at night near abandoned camps and burial grounds, calling the dead and the lost alike.",
		fact: "In classic Arabic bestiaries such as al-Jahiz's 'Book of Animals', the sa'luwa is grouped alongside the ghul and the si'la as the most feared spirits of the wilderness.",
		source: "Al-Jahiz, 'Book of Animals' (9th century); al-Qazwini, 'Wonders of Creation'; Iraqi oral folklore.",
	},
	humbaba: {
		who: "Humbaba (Huwawa), the monstrous guardian of the Cedar Forest.",
		from: "Mesopotamian myth · Epic of Gilgamesh",
		story: "The storm god Enlil appointed Humbaba to terrify mortals and keep them out of the sacred Cedar Forest. When Gilgamesh and Enkidu marched into the woods to fell the great cedars, Humbaba met them with seven terrifying radiances. Only with the sun god Shamash sending thirteen winds to blind the monster could the heroes defeat him.",
		fact: "In Babylonian temples, clay models of sheep intestines with wrinkled lines were compared to 'the face of Humbaba' and used by priests to read omens.",
		source: "The Epic of Gilgamesh, Tablets III–V; clay 'Humbaba masks' in the British Museum.",
	},
	ghoul_scavenger: {
		who: "Ghoul - Scavenger, a bone-gnawing feeder of burial grounds and old battlefields.",
		from: "Pre-Islamic Arabian folklore",
		story: "In desert folklore, ghuls haunt burial grounds and ruins, gnawing bones in the dark. Though dangerous alone, a lone ghul stays low to the ground until the rest of its pack gathers.",
		fact: "Classical Arab poets described meeting ghuls in the wasteland as a test of courage—and warned they rarely hunt alone.",
		source: "Arabian folklore; al-Jahiz, 'Book of Animals' (9th century).",
	},
	ghoul_stalker: {
		who: "Ghoul - Stalker, a silent watcher that follows caravans from the trees and shadows.",
		from: "Pre-Islamic Arabian folklore",
		story: "Drawn by the scent of battlefields, this ghul answers the call whenever one of its pack strikes. Only when every member of the pack closes in together do they reach their full ferocity.",
		fact: "The English word 'ghoul' comes directly from the Arabic ghul.",
		source: "Arabian folklore; the Thousand and One Nights.",
	},
	ghoul_ravager: {
		who: "Ghoul - Ravager, the leaping killer that drops on stragglers from above.",
		from: "Pre-Islamic Arabian folklore",
		story: "Quick to leap from high walls and rocky ledges, this ghul joins the ambush as soon as any member of its pack reveals itself.",
		fact: "Old traveller tales claimed ghuls could imitate human voices to split up a caravan before pouncing.",
		source: "Arabian folklore; al-Qazwini, 'Wonders of Creation'.",
	},
	ghoul_hunter: {
		who: "Ghoul - Hunter, the tireless pursuer that runs down prey across the wasteland.",
		from: "Pre-Islamic Arabian folklore",
		story: "The fourth member of the pack: if even one ghul has fallen or stayed behind, the pack fights cautiously; when all four stand together, every one of them doubles in strength.",
		fact: "Pre-Islamic proverb: 'A ghul without its pack is only half a shadow.'",
		source: "Arabian folklore.",
	},

	// ---------- KURDS ----------
	kawa_the_blacksmith: {
		who: "Kawa (Kaveh), the blacksmith who overthrew the serpent king.",
		from: "Persian and Kurdish legend · Shahnameh · Newroz",
		story: "The tyrant Zahhak had two serpents growing from his shoulders, and they had to eat the brains of two young men every day. Kawa had already lost his sons to them. He raised his leather apron on a spear as a flag and led the people in revolt. Zahhak was chained inside Mount Damavand, and the people were free.",
		fact: "Kurds celebrate Newroz, on March 21, as the day of Kawa's victory, lighting fires on the mountains as he did.",
		source: "Ferdowsi, 'Shahnameh' (around 1010); Kurdish Newroz tradition.",
	},
	zagros_guard: {
		who: "A guard of the Zagros mountain passes.",
		from: "History",
		story: "The Zagros mountains run along the border of Iraq and Iran, and their people have defended them since the beginning of history. In 401 BC, the Greek soldier Xenophon and his 'Ten Thousand' had to march through the land of the Kardouchoi, fierce mountain fighters who rolled stones down on them for seven days.",
		fact: "Many historians link Xenophon's Kardouchoi to the ancestors of the Kurds, though scholars still debate it.",
		source: "Xenophon, 'Anabasis', Book IV.",
	},
	highland_rider: {
		who: "A Kurdish horseman of the highlands.",
		from: "History",
		story: "Kurdish cavalry served many empires, and one Kurdish family built its own. Salah ad-Din (Saladin), a Kurd born in Tikrit in 1137, became sultan of Egypt and Syria. In 1187 he defeated the Crusaders at Hattin and took back Jerusalem. Even his enemies in Europe praised him for his honour.",
		fact: "Saladin died almost penniless, because he had given away his wealth. His tomb is in Damascus.",
		source: "Baha ad-Din ibn Shaddad, 'The Life of Saladin'.",
	},
	mountain_archer: {
		who: "An archer of the mountain peoples who fought the kings of Akkad.",
		from: "History",
		story: "The kings of the plains often fought the mountain peoples of the Zagros. On the Victory Stele of Naram-Sin, the king of Akkad climbs over the Lullubi of the mountains. Not long after, another mountain people, the Gutians, came down and helped bring down the empire of Akkad.",
		fact: "A Lullubi king, Anubanini, carved his own victory relief into a cliff near Sar-e Pol-e Zahab, on today's Iran–Iraq border.",
		source: "The Victory Stele of Naram-Sin (Louvre); the Anubanini rock relief.",
	},
	dengbej_singer: {
		who: "A dengbej: a Kurdish singer of stories.",
		from: "Kurdish oral tradition",
		story: "Dengbej means 'the one who speaks the voice'. These singers sing long stories (stran) of love, war and loss, without any instrument, from memory. For centuries, when Kurdish was often forbidden in books and schools, the dengbej kept history and poetry alive in voices instead of paper.",
		fact: "The city of Diyarbakir opened a 'Dengbej House' where old singers gather every day to sing, so the tradition is not lost.",
		source: "Kurdish oral tradition; the Dengbej House of Diyarbakir.",
	},
	shahmaran: {
		who: "Shahmaran, the queen of snakes: half woman, half serpent.",
		from: "Kurdish and Middle Eastern folklore",
		story: "A young man named Camasb fell into a cave and found the kingdom of snakes, ruled by the wise Shahmaran. She knew every secret of medicine. She let him go home if he promised never to tell anyone about her. But the king fell sick, and his vizier said only Shahmaran's flesh could cure him. Camasb was forced to betray her, and with her death her wisdom passed to him.",
		fact: "Pictures of Shahmaran, painted on glass and copper, are still sold in the bazaars of Mardin and are believed to bring luck and protection.",
		source: "Kurdish folk tale of Shahmaran and Camasb.",
	},
};
