import threading
from django.db import transaction
from .models import StoryLevel, GameRoom, HiddenWord, HintSpot, PlayerAttempt

_SEED_LOCK = threading.Lock()


STORY_LEVELS_DATA = [
    {
        'level_number': 1,
        'title': 'The Brass Lanterns of Oakhaven',
        'subtitle': 'Volume I · Early Archival Records of the Valley Wardens',
        'difficulty': 'Novice',
        'time_limit_seconds': 120,
        'base_points': 400,
        'encyclopedia_section': 'Chronicles of Oakhaven',
        'default_clue': (
            'Search for the founding artisan or sacred relic mentioned in Oakhaven’s lantern guild ledger.'
        ),
        # 6 Named Characters (>0), 9 Named Things total
        'named_characters': [
            'Alaric', 'Bramwell', 'Corinna', 'Dorian', 'Elspeth', 'Fenwick'
        ],
        'named_things': [
            {'word': 'Alaric', 'category': 'Character', 'description': 'Master lantern-smith of the northern ridge.'},
            {'word': 'Bramwell', 'category': 'Character', 'description': 'Keeper of the oak-lined tollgate.'},
            {'word': 'Corinna', 'category': 'Character', 'description': 'Cartographer who charted the valley fog.'},
            {'word': 'Dorian', 'category': 'Character', 'description': 'Apprentice who tended the ember kilns.'},
            {'word': 'Elspeth', 'category': 'Character', 'description': 'Chronicler of the first brass guild.'},
            {'word': 'Fenwick', 'category': 'Character', 'description': 'Nightwatch courier along the timber bridge.'},
            {'word': 'Oakhaven', 'category': 'Place', 'description': 'The misty timber settlement nestled in the valley.'},
            {'word': 'Sunstone', 'category': 'Artifact', 'description': 'Amber mineral that fuels smokeless lanterns.'},
            {'word': 'Starlight', 'category': 'Phenomenon', 'description': 'Clear winter radiance recorded in guild almanacs.'},
        ],
        'story_paragraphs': [
            {
                'id': 'l1-p1',
                'heading': 'Section 1.1 — Origins of the Valley Guild',
                'lines': [
                    'In the earliest winter archives of Oakhaven, master smith Alaric forged hollow',
                    'brass cages designed to shield delicate flames from mountain gusts. Beside',
                    'the cedar workshop, gatekeeper Bramwell weighed parcels of glowing Sunstone',
                    'brought down by mule trains before dusk settled over the pines.',
                    'Surveyor Corinna recorded every timber post along the winding road while',
                    'clear Starlight spilled across the frozen millpond and slate rooftops.',
                ],
                'asciiArt': {
                    'title': 'Plate I-A · Typewriter Schematic: Brass Lantern of Oakhaven',
                    'caption': 'Keyboard-letter rendering of Alaric’s windproof lantern housing.',
                    'artLines': [
                        '        .---.        ',
                        '       / OAK \\       ',
                        '      +-------+      ',
                        '      |  (*)  |      ',
                        '      | /SUN\\ |      ',
                        '      | \\___/ |      ',
                        '      +-------+      ',
                        '     [BRASS-01]      ',
                    ],
                },
            },
            {
                'id': 'l1-p2',
                'heading': 'Section 1.2 — The Nightwatch Ledger',
                'lines': [
                    'Whenever autumn fog swallowed the river crossing, young Dorian stoked the',
                    'copper kilns until sparks danced upward like golden moths. Scribe Elspeth',
                    'copied each beacon timing into stitched parchment ledgers for travelers.',
                    'At midnight, courier Fenwick carried sealed dispatches across the valley,',
                    'trusting the warm amber glow of Oakhaven to guide every footstep home.',
                ],
                'asciiArt': {
                    'title': 'Plate I-B · Keyboard Study: Valley Courier & Pine Bridge',
                    'caption': 'Typed glyph tableau showing Fenwick’s lantern path over the river.',
                    'artLines': [
                        '   /\\   /\\      (*)  ',
                        '  /  \\ /  \\    /|\\   ',
                        ' /PINE\\PINE\\====+====',
                        ' ~~~~~~~~~~~~~~~~~~~~',
                        '  RIVER FOG ARCHIVE  ',
                    ],
                },
            },
        ],
    },
    {
        'level_number': 2,
        'title': 'The Clockwork Ferry of Solis',
        'subtitle': 'Volume II · Maritime Engineering of the Sunlit Strait',
        'difficulty': 'Adept',
        'time_limit_seconds': 150,
        'base_points': 600,
        'encyclopedia_section': 'Maritime & Clockwork',
        'default_clue': (
            'Seek the navigators and brass instruments that steered the spring-driven barge across Solis.'
        ),
        # 10 Named Characters (> 1.5 * 6 = 9), 15 Named Things (> 1.5 * 9 = 13.5)
        'named_characters': [
            'Gideon', 'Helena', 'Ignatius', 'Jocelyn', 'Kaelen',
            'Lyra', 'Mordecai', 'Nerissa', 'Orin', 'Petra'
        ],
        'named_things': [
            {'word': 'Gideon', 'category': 'Character', 'description': 'Chief helmsman of the clockwork hull.'},
            {'word': 'Helena', 'category': 'Character', 'description': 'Horologist who calibrated the mainspring.'},
            {'word': 'Ignatius', 'category': 'Character', 'description': 'Foundry engineer behind the bronze paddles.'},
            {'word': 'Jocelyn', 'category': 'Character', 'description': 'Harbor signaler using mirror semaphores.'},
            {'word': 'Kaelen', 'category': 'Character', 'description': 'Diver inspecting submerged anchor chains.'},
            {'word': 'Lyra', 'category': 'Character', 'description': 'Astrophysicist charting coastal tides.'},
            {'word': 'Mordecai', 'category': 'Character', 'description': 'Quartermaster guarding salt-cured charts.'},
            {'word': 'Nerissa', 'category': 'Character', 'description': 'Weatherwatcher of the eastern breakwater.'},
            {'word': 'Orin', 'category': 'Character', 'description': 'Bellows operator in the dockyard forge.'},
            {'word': 'Petra', 'category': 'Character', 'description': 'Geometer drafting gear ratios on slate.'},
            {'word': 'Solis', 'category': 'Place', 'description': 'The shimmering strait linking two limestone cliffs.'},
            {'word': 'Astrolabe', 'category': 'Artifact', 'description': 'Rotating brass disk measuring solar altitude.'},
            {'word': 'Tidebreaker', 'category': 'Vessel', 'description': 'The famous spring-wound passenger ferry.'},
            {'word': 'Ambergris', 'category': 'Substance', 'description': 'Waxy sea resin used to waterproof gears.'},
            {'word': 'Vanguard', 'category': 'Landmark', 'description': 'Granite lighthouse guarding the outer channel.'},
        ],
        'story_paragraphs': [
            {
                'id': 'l2-p1',
                'heading': 'Section 2.1 — Winding the Mainspring',
                'lines': [
                    'Across the bright strait of Solis, engineers abandoned canvas sails to',
                    'launch the geared vessel Tidebreaker from drydock. Helmsman Gideon tested',
                    'its twin rudders while horologist Helena wound coiled steel springs beside',
                    'foundry master Ignatius. On the limestone pier, signaler Jocelyn flashed',
                    'solar mirrors toward Vanguard tower, alerting diver Kaelen beneath the keel.',
                ],
                'asciiArt': {
                    'title': 'Plate II-A · Typewriter Diagram: Clockwork Ferry Tidebreaker',
                    'caption': 'Keyboard character profile of the geared hull and paddle wheels.',
                    'artLines': [
                        '      __|__   [SOLIS]   ',
                        '   __|  o  |__  (o)     ',
                        '  / TIDEBREAKER \\=====> ',
                        '  \\___(O)===(O)__/      ',
                        ' ~~~~~~~~~~~~~~~~~~~~~~ ',
                    ],
                },
            },
            {
                'id': 'l2-p2',
                'heading': 'Section 2.2 — Tides and Brass Bearings',
                'lines': [
                    'Astronomer Lyra aligned a gilded Astrolabe to track high water while',
                    'quartermaster Mordecai sealed bronze bearings with fragrant Ambergris.',
                    'From the eastern breakwater, Nerissa called out squall warnings to Orin',
                    'at the forge bellows. Inside the chart cabin, geometer Petra etched',
                    'spiral gear ratios so the ferry crossed Solis without losing a beat.',
                ],
                'asciiArt': {
                    'title': 'Plate II-B · Keyboard Plate: Brass Astrolabe & Lighthouse',
                    'caption': 'Letter-art beacon beaming over the sunlit strait.',
                    'artLines': [
                        '     *   (ASTROLABE)    ',
                        '    /|\\    .---.        ',
                        '   / | \\  (( O ))===>   ',
                        '     |     | V |        ',
                        '   --+-----+---+--      ',
                    ],
                },
            },
        ],
    },
    {
        'level_number': 3,
        'title': 'The Glass Observatory of Veyra',
        'subtitle': 'Volume III · Optics, Starlight & Celestial Cartography',
        'difficulty': 'Scholar',
        'time_limit_seconds': 180,
        'base_points': 850,
        'encyclopedia_section': 'Celestial Optics',
        'default_clue': (
            'Locate the sky-watchers and optical instruments hidden within Veyra’s terraced dome.'
        ),
        # 16 Named Characters (> 1.5 * 10 = 15), 23 Named Things (> 1.5 * 15 = 22.5)
        'named_characters': [
            'Quintus', 'Rowena', 'Soren', 'Thalia', 'Ulric', 'Vespera',
            'Waverly', 'Xander', 'Yvette', 'Zephyr', 'Aurelia', 'Balthazar',
            'Cassian', 'Delphine', 'Evander', 'Fiora'
        ],
        'named_things': [
            {'word': 'Quintus', 'category': 'Character', 'description': 'Elder lens-grinder of the dome.'},
            {'word': 'Rowena', 'category': 'Character', 'description': 'Mathematician computing comet arcs.'},
            {'word': 'Soren', 'category': 'Character', 'description': 'Custodian of the silver meridian ring.'},
            {'word': 'Thalia', 'category': 'Character', 'description': 'Illustrator of zodiac star plates.'},
            {'word': 'Ulric', 'category': 'Character', 'description': 'Silversmith coating parabolic mirrors.'},
            {'word': 'Vespera', 'category': 'Character', 'description': 'Nocturnal observer of twilight planets.'},
            {'word': 'Waverly', 'category': 'Character', 'description': 'Librarian indexing celestial ephemerides.'},
            {'word': 'Xander', 'category': 'Character', 'description': 'Architect of the revolving glass cupola.'},
            {'word': 'Yvette', 'category': 'Character', 'description': 'Chemist refining crystal quartz.'},
            {'word': 'Zephyr', 'category': 'Character', 'description': 'Messenger scaling the spiral stairways.'},
            {'word': 'Aurelia', 'category': 'Character', 'description': 'Keeper of the solar spectrum archive.'},
            {'word': 'Balthazar', 'category': 'Character', 'description': 'Master of pendulum escapements.'},
            {'word': 'Cassian', 'category': 'Character', 'description': 'Cartographer of lunar craters.'},
            {'word': 'Delphine', 'category': 'Character', 'description': 'Recorder of eclipse shadows.'},
            {'word': 'Evander', 'category': 'Character', 'description': 'Sculptor of counterweight gears.'},
            {'word': 'Fiora', 'category': 'Character', 'description': 'Botanist tending rooftop moss gardens.'},
            {'word': 'Veyra', 'category': 'Place', 'description': 'Cliffside citadel crowned by translucent domes.'},
            {'word': 'Prism', 'category': 'Artifact', 'description': 'Fluted crystal splitting starbeams into bands.'},
            {'word': 'Celestia', 'category': 'Artifact', 'description': 'Giant brass globe engraved with constellations.'},
            {'word': 'Moonstone', 'category': 'Mineral', 'description': 'Milky gemstone used for Vernier dials.'},
            {'word': 'Chronometer', 'category': 'Artifact', 'description': 'Precision timepiece synchronized to sidereal noon.'},
            {'word': 'Eclipsia', 'category': 'Event', 'description': 'Rare triple alignment noted in Volume III.'},
            {'word': 'Labyrinth', 'category': 'Structure', 'description': 'Subterranean optical tunnel beneath the dome.'},
        ],
        'story_paragraphs': [
            {
                'id': 'l3-p1',
                'heading': 'Section 3.1 — Grinding the Great Lenses',
                'lines': [
                    'High above the terraced cliffs of Veyra, elder lens-grinder Quintus polished',
                    'quartz blanks beside mathematician Rowena and ring custodian Soren. Artist',
                    'Thalia sketched faint nebulae while silversmith Ulric coated concave mirrors.',
                    'At dusk, Vespera tilted the great Prism toward the horizon as Waverly logged',
                    'plates and architect Xander checked the brass rollers of the dome.',
                ],
                'asciiArt': {
                    'title': 'Plate III-A · Typewriter Dome: Observatory of Veyra',
                    'caption': 'Keyboard architecture of Xander’s revolving glass cupola.',
                    'artLines': [
                        '        .-\'\'\'-.        ',
                        '      .\' / | \\ \'.      ',
                        '     /  /PRISM\\  \\     ',
                        '    |==+=======+==|    ',
                        '    |  | VEYRA |  |    ',
                        '    +--+-------+--+    ',
                    ],
                },
            },
            {
                'id': 'l3-p2',
                'heading': 'Section 3.2 — Chambers of the Labyrinth',
                'lines': [
                    'Down inside the dark optical Labyrinth, chemist Yvette purified crystal',
                    'salts while nimble Zephyr carried brass lenses up to Aurelia. Clockmaker',
                    'Balthazar tuned a master Chronometer inlaid with luminous Moonstone dials,',
                    'guiding lunar mapper Cassian and eclipse scholar Delphine through Eclipsia.',
                    'Near the rotating Celestia globe, Evander oiled iron counterweights while',
                    'Fiora cataloged nocturnal ferns thriving under filtered skylight.',
                ],
                'asciiArt': {
                    'title': 'Plate III-B · Keyboard Art: Celestia Sphere & Chronometer',
                    'caption': 'Typewritten orbital rings used during the Eclipsia survey.',
                    'artLines': [
                        '       . *  .  *       ',
                        '    .-(CELESTIA)-.     ',
                        '   /  (   (+)   ) \\    ',
                        '   \\   \'-------\'  /    ',
                        '    \'-.CHRONO.--.\'     ',
                    ],
                },
            },
        ],
    },
    {
        'level_number': 4,
        'title': 'The Grand Parliament of Astralon',
        'subtitle': 'Volume IV · The Convergence of Twenty-Five Envoys',
        'difficulty': 'Archivist',
        'time_limit_seconds': 220,
        'base_points': 1200,
        'encyclopedia_section': 'Imperial Treaties',
        'default_clue': (
            'Uncover the envoys and relics gathered inside the marbled assembly of Astralon.'
        ),
        # 25 Named Characters (> 1.5 * 16 = 24), 35 Named Things (> 1.5 * 23 = 34.5)
        'named_characters': [
            'Garrick', 'Honoria', 'Ivor', 'Jasmina', 'Kendrick',
            'Leona', 'Magnus', 'Nadia', 'Octavian', 'Paloma',
            'Quentin', 'Rosalind', 'Sylvester', 'Tamsin', 'Ulysses',
            'Valeria', 'Winston', 'Ximena', 'Yorick', 'Zara',
            'Ambrose', 'Beatrix', 'Cyprian', 'Daphne', 'Ezekiel'
        ],
        'named_things': [
            {'word': 'Garrick', 'category': 'Character', 'description': 'Northern marshal of the iron passes.'},
            {'word': 'Honoria', 'category': 'Character', 'description': 'Speaker of the marble rotunda.'},
            {'word': 'Ivor', 'category': 'Character', 'description': 'Envoy from the timber guilds.'},
            {'word': 'Jasmina', 'category': 'Character', 'description': 'Jurist drafting maritime charters.'},
            {'word': 'Kendrick', 'category': 'Character', 'description': 'Warden of the mountain beacons.'},
            {'word': 'Leona', 'category': 'Character', 'description': 'Treasurer weighing silver ingots.'},
            {'word': 'Magnus', 'category': 'Character', 'description': 'Grand archivist of Meridian.'},
            {'word': 'Nadia', 'category': 'Character', 'description': 'Diplomat of the southern archipelago.'},
            {'word': 'Octavian', 'category': 'Character', 'description': 'Chronicler of royal treaties.'},
            {'word': 'Paloma', 'category': 'Character', 'description': 'Herald bearing olive seals.'},
            {'word': 'Quentin', 'category': 'Character', 'description': 'Steward of the vaulted libraries.'},
            {'word': 'Rosalind', 'category': 'Character', 'description': 'Botanical envoy of the highland valleys.'},
            {'word': 'Sylvester', 'category': 'Character', 'description': 'Master mason of the great obelisk.'},
            {'word': 'Tamsin', 'category': 'Character', 'description': 'Cartographer of caravan routes.'},
            {'word': 'Ulysses', 'category': 'Character', 'description': 'Admiral of the golden fleet.'},
            {'word': 'Valeria', 'category': 'Character', 'description': 'Judge of the Covenant chamber.'},
            {'word': 'Winston', 'category': 'Character', 'description': 'Keeper of ceremonial keys.'},
            {'word': 'Ximena', 'category': 'Character', 'description': 'Astronomer envoy from Veyra.'},
            {'word': 'Yorick', 'category': 'Character', 'description': 'Bell-ringer of the civic campanile.'},
            {'word': 'Zara', 'category': 'Character', 'description': 'Cipher scholar translating ancient tablets.'},
            {'word': 'Ambrose', 'category': 'Character', 'description': 'Patron of illuminated manuscripts.'},
            {'word': 'Beatrix', 'category': 'Character', 'description': 'Weaver of parliamentary tapestries.'},
            {'word': 'Cyprian', 'category': 'Character', 'description': 'Physician of the citadel infirmary.'},
            {'word': 'Daphne', 'category': 'Character', 'description': 'Musician composing choral fanfares.'},
            {'word': 'Ezekiel', 'category': 'Character', 'description': 'Seer guarding the Phoenix brazier.'},
            {'word': 'Astralon', 'category': 'Place', 'description': 'Capital citadel uniting all four provinces.'},
            {'word': 'Meridian', 'category': 'Realm', 'description': 'The grand continent mapped across the Chronicle.'},
            {'word': 'Sovereign', 'category': 'Artifact', 'description': 'Gilded gavel struck to open assembly sessions.'},
            {'word': 'Aetherium', 'category': 'Mineral', 'description': 'Luminescent alloy inlaid into the rotunda floor.'},
            {'word': 'Covenant', 'category': 'Document', 'description': 'Charter binding the guilds in shared peace.'},
            {'word': 'Obelisk', 'category': 'Monument', 'description': 'Carved spire standing in the central plaza.'},
            {'word': 'Constellation', 'category': 'Emblem', 'description': 'Seven-star crest woven into envoy banners.'},
            {'word': 'Phoenix', 'category': 'Emblem', 'description': 'Bronze crest perched above the central hearth.'},
            {'word': 'Sanctum', 'category': 'Place', 'description': 'Inner vault safeguarding the oldest scrolls.'},
            {'word': 'Codex', 'category': 'Artifact', 'description': 'Bound master volume summarizing all knowledge.'},
        ],
        'story_paragraphs': [
            {
                'id': 'l4-p1',
                'heading': 'Section 4.1 — Assembly Beneath the Obelisk',
                'lines': [
                    'In the golden capital of Astralon, Speaker Honoria struck the Sovereign',
                    'gavel beneath an Obelisk inlaid with gleaming Aetherium. Marshal Garrick',
                    'greeted timber envoy Ivor, maritime jurist Jasmina, and beacon warden',
                    'Kendrick across the steps of Meridian. Beside the silver treasury scales,',
                    'Leona conferred with Grand Archivist Magnus, island diplomat Nadia,',
                    'chronicler Octavian, and olive-bearing herald Paloma before the Covenant.',
                ],
                'asciiArt': {
                    'title': 'Plate IV-A · Typewriter Monument: Obelisk of Astralon',
                    'caption': 'Keyboard silhouette of the plaza spire and envoy pillars.',
                    'artLines': [
                        '          /\\          ',
                        '         /  \\         ',
                        '        |AETH|        ',
                        '        |OBEL|        ',
                        '   [=== |ISK | ===]   ',
                        '  /_____|____|_____\\  ',
                    ],
                },
            },
            {
                'id': 'l4-p2',
                'heading': 'Section 4.2 — Seals of the Inner Sanctum',
                'lines': [
                    'Inside the vaulted Sanctum, steward Quentin unrolled the master Codex',
                    'for highland envoy Rosalind, master mason Sylvester, route-mapper Tamsin,',
                    'and fleet admiral Ulysses. Judge Valeria verified wax impressions while',
                    'key-keeper Winston escorted astronomer Ximena past bell-ringer Yorick and',
                    'cipher scholar Zara beneath banners stitched with the Constellation crest.',
                ],
                'asciiArt': {
                    'title': 'Plate IV-B · Keyboard Plate: The Sealed Meridian Codex',
                    'caption': 'Typewritten folio depicting the seven-star Constellation seal.',
                    'artLines': [
                        '   .==============.   ',
                        '   || * CODEX *  ||   ',
                        '   ||  MERIDIAN  ||   ',
                        '   ||   (SEAL)   ||   ',
                        '   \'==============\'   ',
                    ],
                },
            },
            {
                'id': 'l4-p3',
                'heading': 'Section 4.3 — The Phoenix Hearth Choir',
                'lines': [
                    'As evening bells echoed across Astralon, manuscript patron Ambrose stood',
                    'near tapestry weaver Beatrix and citadel physician Cyprian. Musician',
                    'Daphne lifted a silver flute beside seer Ezekiel, whose bronze Phoenix',
                    'brazier illuminated the final page of Meridian’s enduring Covenant.',
                ],
                'asciiArt': {
                    'title': 'Plate IV-C · Typewriter Emblem: Phoenix Hearth of Astralon',
                    'caption': 'Keyboard art finale celebrating the unified Chronicle.',
                    'artLines': [
                        '     \\  (PHOENIX)  /    ',
                        '      \\   \\ | /   /     ',
                        '       \'--[===]--\'      ',
                        '      ~~~~~~~~~~~~~     ',
                        '     ETERNAL ARCHIVE    ',
                    ],
                },
            },
        ],
    },
]


def ensure_seed_data(force_update=False):
    """
    Seeds the 4 story levels and public room 'CHRONO' ONLY if missing (or force_update=True).
    Avoids writing on every GET/POST request so SQLite never experiences unnecessary write locks.
    """
    if not force_update:
        if (
            StoryLevel.objects.count() >= len(STORY_LEVELS_DATA)
            and GameRoom.objects.filter(code='CHRONO').exists()
        ):
            return

    with _SEED_LOCK:
        if not force_update:
            if (
                StoryLevel.objects.count() >= len(STORY_LEVELS_DATA)
                and GameRoom.objects.filter(code='CHRONO').exists()
            ):
                return

        with transaction.atomic():
            level_map = {}
            for data in STORY_LEVELS_DATA:
                if force_update:
                    level, _ = StoryLevel.objects.update_or_create(
                        level_number=data['level_number'],
                        defaults=data,
                    )
                else:
                    level, _ = StoryLevel.objects.get_or_create(
                        level_number=data['level_number'],
                        defaults=data,
                    )
                level_map[data['level_number']] = level

            if not GameRoom.objects.filter(code='CHRONO').exists():
                _create_chrono_room(level_map)


def _create_chrono_room(level_map):
        room = GameRoom.objects.create(
            code='CHRONO',
            title='The Grand Meridian Hunt',
            hider_name='Archivist_Elspeth',
            description=(
                'Official 4-chapter hide-and-seek chronicle across Oakhaven, Solis, Veyra, and Astralon. '
                'Words are hidden beneath other words, between lines, on top of matching words, and inside keyboard art.'
            ),
            is_public=True,
        )

        # Hidden words across Levels 1..4 demonstrating all hiding types
        hw_specs = [
            # Level 1 (lines 1..11)
            {
                'level': level_map[1],
                'word': 'Sunstone',
                'hiding_type': 'under_word',
                'paragraph_index': 0,
                'line_number': 3,
                'cover_word': 'lantern',
                'position_index': 4,
                'opening_clue': 'An amber valley mineral that fuels smokeless beacons without soot.',
                'order_index': 1,
                'hints': [
                    (0, 3, 'Look beneath a word glowing beside gatekeeper Bramwell’s scales.', 1),
                    (0, 4, 'Bramwell weighed this precious fuel before dusk hit the pines.', 2),
                ],
            },
            {
                'level': level_map[1],
                'word': 'Fenwick',
                'hiding_type': 'between_lines',
                'paragraph_index': 1,
                'line_number': 9,
                'cover_word': '',
                'position_index': 2,
                'opening_clue': 'The midnight courier who carries sealed dispatches across the timber bridge.',
                'order_index': 2,
                'hints': [
                    (1, 9, 'Peek into the narrow breathing space between the ledger lines at midnight.', 3),
                ],
            },
            # Level 2 (lines 1..10)
            {
                'level': level_map[2],
                'word': 'Tidebreaker',
                'hiding_type': 'inside_ascii_art',
                'paragraph_index': 0,
                'line_number': 2,
                'cover_word': 'TIDEBREAKER',
                'position_index': 0,
                'opening_clue': 'A famous spring-wound vessel engineered to cross the sunlit strait without sails.',
                'order_index': 1,
                'hints': [
                    (0, 2, 'Inspect the typewriter hull diagram in Plate II-A carefully.', 1),
                    (0, 3, 'Its name is etched directly inside the keyboard vessel sketch.', 2),
                ],
            },
            {
                'level': level_map[2],
                'word': 'Astrolabe',
                'hiding_type': 'on_top_word',
                'paragraph_index': 1,
                'line_number': 6,
                'cover_word': 'Astrolabe',
                'position_index': 3,
                'opening_clue': 'A gilded rotating disk used by Lyra to measure solar altitude above Solis.',
                'order_index': 2,
                'hints': [
                    (1, 6, 'Sometimes the sharpest hiding spot is inked twice right on top of itself.', 3),
                ],
            },
            # Level 3 (lines 1..11)
            {
                'level': level_map[3],
                'word': 'Vespera',
                'hiding_type': 'margin_fold',
                'paragraph_index': 0,
                'line_number': 4,
                'cover_word': 'Fold',
                'position_index': 0,
                'opening_clue': 'A nocturnal sky-watcher who tilts the crystal prism toward twilight horizons.',
                'order_index': 1,
                'hints': [
                    (0, 4, 'Check the folded archival margin flap alongside Section 3.1.', 1),
                    (0, 5, 'She observes twilight planets beside Xander’s revolving dome.', 2),
                ],
            },
            {
                'level': level_map[3],
                'word': 'Chronometer',
                'hiding_type': 'under_word',
                'paragraph_index': 1,
                'line_number': 8,
                'cover_word': 'pendulum',
                'position_index': 3,
                'opening_clue': 'A precision timepiece synchronized to sidereal noon with milky gemstone dials.',
                'order_index': 2,
                'hints': [
                    (1, 8, 'Search beneath a timekeeping word in Balthazar’s subterranean workshop.', 3),
                ],
            },
            # Level 4 (lines 1..15)
            {
                'level': level_map[4],
                'word': 'Aetherium',
                'hiding_type': 'inside_ascii_art',
                'paragraph_index': 0,
                'line_number': 2,
                'cover_word': 'AETH',
                'position_index': 0,
                'opening_clue': 'A luminescent alloy inlaid into the rotunda floor and the central spire.',
                'order_index': 1,
                'hints': [
                    (0, 2, 'Read the letters carved into the upper tier of the Obelisk typewriter plate.', 1),
                ],
            },
            {
                'level': level_map[4],
                'word': 'Phoenix',
                'hiding_type': 'between_lines',
                'paragraph_index': 2,
                'line_number': 14,
                'cover_word': '',
                'position_index': 3,
                'opening_clue': 'The bronze emblem perched above Ezekiel’s final hearth brazier.',
                'order_index': 2,
                'hints': [
                    (2, 14, 'Look between the closing lines of the Parliament choir section.', 2),
                    (2, 15, 'Near seer Ezekiel and musician Daphne, just above the final brazier line.', 3),
                ],
            },
        ]

        hint_counter = 1
        for spec in hw_specs:
            hw = HiddenWord.objects.create(
                room=room,
                level=spec['level'],
                word=spec['word'],
                hiding_type=spec['hiding_type'],
                paragraph_index=spec['paragraph_index'],
                line_number=spec['line_number'],
                cover_word=spec['cover_word'],
                position_index=spec['position_index'],
                opening_clue=spec['opening_clue'],
                order_index=spec['order_index'],
            )
            for p_idx, l_num, h_text, q_val in spec['hints']:
                if hint_counter <= 10:
                    HintSpot.objects.create(
                        room=room,
                        level=spec['level'],
                        hidden_word=hw,
                        hint_number=hint_counter,
                        paragraph_index=p_idx,
                        line_number=l_num,
                        indirect_hint=h_text,
                        unlock_quarter=q_val,
                    )
                    hint_counter += 1

        # Seed sample leaderboard entries so Leaderboard looks alive from day one
        PlayerAttempt.objects.create(
            room=room,
            player_name='Corinna_Prime',
            role='seeker',
            current_level=4,
            total_points=4120,
            total_time_seconds=318,
            found_words=[
                {'word': 'Sunstone', 'level': 1, 'points_earned': 560, 'quarter': 1, 'time_taken': 24},
                {'word': 'Fenwick', 'level': 1, 'points_earned': 520, 'quarter': 2, 'time_taken': 45},
                {'word': 'Tidebreaker', 'level': 2, 'points_earned': 790, 'quarter': 1, 'time_taken': 31},
                {'word': 'Astrolabe', 'level': 2, 'points_earned': 680, 'quarter': 2, 'time_taken': 58},
                {'word': 'Vespera', 'level': 3, 'points_earned': 920, 'quarter': 2, 'time_taken': 62},
                {'word': 'Chronometer', 'level': 3, 'points_earned': 650, 'quarter': 3, 'time_taken': 98},
            ],
            hints_used=1,
            hint_penalty_total=90,
            completed=True,
        )
        PlayerAttempt.objects.create(
            room=room,
            player_name='Alaric_Scout',
            role='seeker',
            current_level=3,
            total_points=2340,
            total_time_seconds=244,
            found_words=[
                {'word': 'Sunstone', 'level': 1, 'points_earned': 510, 'quarter': 2, 'time_taken': 38},
                {'word': 'Fenwick', 'level': 1, 'points_earned': 460, 'quarter': 3, 'time_taken': 67},
                {'word': 'Tidebreaker', 'level': 2, 'points_earned': 720, 'quarter': 2, 'time_taken': 52},
                {'word': 'Astrolabe', 'level': 2, 'points_earned': 650, 'quarter': 3, 'time_taken': 87},
            ],
            hints_used=2,
            hint_penalty_total=150,
            completed=False,
        )
