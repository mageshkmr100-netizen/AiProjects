from rest_framework import serializers
from .models import StoryLevel, GameRoom, HiddenWord, HintSpot, PlayerAttempt
from .validators import validate_named_single_word


class StoryLevelSerializer(serializers.ModelSerializer):
    named_characters_count = serializers.SerializerMethodField()
    named_things_count = serializers.SerializerMethodField()

    class Meta:
        model = StoryLevel
        fields = [
            'id', 'level_number', 'title', 'subtitle', 'difficulty',
            'time_limit_seconds', 'base_points', 'encyclopedia_section',
            'story_paragraphs', 'named_characters', 'named_things',
            'default_clue', 'named_characters_count', 'named_things_count',
        ]

    def get_named_characters_count(self, obj):
        return len(obj.named_characters or [])

    def get_named_things_count(self, obj):
        return len(obj.named_things or [])


class HiddenWordHiderSerializer(serializers.ModelSerializer):
    level_number = serializers.IntegerField(source='level.level_number', read_only=True)

    class Meta:
        model = HiddenWord
        fields = [
            'id', 'level', 'level_number', 'word', 'hiding_type',
            'paragraph_index', 'line_number', 'cover_word',
            'position_index', 'opening_clue', 'order_index',
        ]


class HiddenWordSeekerSerializer(serializers.ModelSerializer):
    level_number = serializers.IntegerField(source='level.level_number', read_only=True)
    word_length = serializers.SerializerMethodField()

    class Meta:
        model = HiddenWord
        fields = [
            'id', 'level_number', 'hiding_type',
            'paragraph_index', 'line_number', 'cover_word',
            'position_index', 'opening_clue', 'order_index', 'word_length',
        ]

    def get_word_length(self, obj):
        return len(obj.word or '')


class HintSpotSerializer(serializers.ModelSerializer):
    level_number = serializers.IntegerField(source='level.level_number', read_only=True)
    hidden_word_id = serializers.IntegerField(source='hidden_word.id', read_only=True, allow_null=True)

    class Meta:
        model = HintSpot
        fields = [
            'id', 'level', 'level_number', 'hidden_word', 'hidden_word_id',
            'hint_number', 'paragraph_index', 'line_number',
            'indirect_hint', 'unlock_quarter',
        ]


class GameRoomSerializer(serializers.ModelSerializer):
    hidden_words_count = serializers.SerializerMethodField()
    hints_count = serializers.SerializerMethodField()
    levels_configured = serializers.SerializerMethodField()

    class Meta:
        model = GameRoom
        fields = [
            'id', 'code', 'title', 'hider_name', 'description',
            'is_public', 'created_at', 'hidden_words_count',
            'hints_count', 'levels_configured',
        ]

    def get_hidden_words_count(self, obj):
        return obj.hidden_words.count()

    def get_hints_count(self, obj):
        return obj.hint_spots.count()

    def get_levels_configured(self, obj):
        return sorted(list(obj.hidden_words.values_list('level__level_number', flat=True).distinct()))


class PlayerAttemptSerializer(serializers.ModelSerializer):
    room_code = serializers.CharField(source='room.code', read_only=True)
    room_title = serializers.CharField(source='room.title', read_only=True)
    found_count = serializers.SerializerMethodField()

    class Meta:
        model = PlayerAttempt
        fields = [
            'id', 'room', 'room_code', 'room_title', 'player_name', 'role',
            'current_level', 'total_points', 'total_time_seconds',
            'found_words', 'found_count', 'hints_used',
            'hint_penalty_total', 'completed', 'created_at', 'updated_at',
        ]

    def get_found_count(self, obj):
        return len(obj.found_words or [])
