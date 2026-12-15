from django.test import TestCase
from rest_framework.test import APIClient
from .models import StoryLevel, GameRoom, HiddenWord, HintSpot
from .story_seed import ensure_seed_data
from .validators import validate_named_single_word


class WordSeekersApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        ensure_seed_data()

    def test_character_scaling_exceeds_1_5x_per_level(self):
        levels = list(StoryLevel.objects.order_by('level_number'))
        self.assertEqual(len(levels), 4)
        for i in range(1, len(levels)):
            prev_count = len(levels[i - 1].named_characters)
            curr_count = len(levels[i].named_characters)
            self.assertGreater(curr_count, prev_count * 1.5)

    def test_validator_rejects_grammar_pronouns_and_multiword(self):
        lvl1 = StoryLevel.objects.get(level_number=1)
        self.assertFalse(validate_named_single_word('the', lvl1)[0])
        self.assertFalse(validate_named_single_word('he', lvl1)[0])
        self.assertFalse(validate_named_single_word('they', lvl1)[0])
        self.assertFalse(validate_named_single_word('Alaric Smith', lvl1)[0])
        self.assertTrue(validate_named_single_word('Alaric', lvl1)[0])
        self.assertTrue(validate_named_single_word('Sunstone', lvl1)[0])

    def test_max_10_hints_per_room(self):
        resp = self.client.post('/api/rooms/', {
            'title': 'Test Room',
            'hider_name': 'Tester',
        }, format='json')
        self.assertEqual(resp.status_code, 201)
        code = resp.data['code']

        for i in range(10):
            r = self.client.post(f'/api/rooms/{code}/hints/', {
                'level_number': 1,
                'paragraph_index': 0,
                'line_number': i + 1,
                'indirect_hint': f'Hint #{i + 1}',
                'unlock_quarter': 1,
            }, format='json')
            self.assertEqual(r.status_code, 201)

        r11 = self.client.post(f'/api/rooms/{code}/hints/', {
            'level_number': 1,
            'paragraph_index': 0,
            'line_number': 1,
            'indirect_hint': 'Too many hints',
            'unlock_quarter': 1,
        }, format='json')
        self.assertEqual(r11.status_code, 400)

    def test_seeker_proximity_and_quarter_shoutout_flow(self):
        start = self.client.post('/api/attempts/start/', {
            'room_code': 'CHRONO',
            'player_name': 'SeekTester',
        }, format='json')
        self.assertEqual(start.status_code, 201)
        attempt_id = start.data['id']

        room = GameRoom.objects.get(code='CHRONO')
        hw = HiddenWord.objects.filter(room=room, level__level_number=1, word='Sunstone').first()
        self.assertIsNotNone(hw)

        # Check spot near hw.line_number (within 5 lines)
        check = self.client.post(f'/api/attempts/{attempt_id}/check-spot/', {
            'level_number': 1,
            'line_number': hw.line_number + 2,
            'elapsed_seconds': 15,
            'used_hint_ids': [],
        }, format='json')
        self.assertEqual(check.status_code, 200)
        self.assertTrue(check.data['within_five_lines'])
        self.assertIsNotNone(check.data['offered_hint'])

        # Shoutout with clicked spot_id in Quarter 1
        shout = self.client.post(f'/api/attempts/{attempt_id}/shoutout/', {
            'spot_id': hw.id,
            'shouted_word': 'Sunstone',
            'level_number': 1,
            'elapsed_level_seconds': 20,
            'total_elapsed_seconds': 20,
        }, format='json')
        self.assertEqual(shout.status_code, 200)
        self.assertTrue(shout.data['correct'])
        self.assertEqual(shout.data['quarter'], 1)
        self.assertEqual(shout.data['points_earned'], 600)  # 400 * 1.5 for Q1

    def test_ensure_seed_data_does_not_write_when_already_seeded(self):
        from .story_seed import ensure_seed_data
        # Once seeded in setUp, calling ensure_seed_data() again should only do read checks (no UPDATE/INSERT)
        with self.assertNumQueries(2):
            ensure_seed_data()

