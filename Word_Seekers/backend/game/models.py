import random
import string
from django.db import models


def generate_room_code():
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))


class StoryLevel(models.Model):
    DIFFICULTY_CHOICES = [
        ('Novice', 'Novice'),
        ('Adept', 'Adept'),
        ('Scholar', 'Scholar'),
        ('Archivist', 'Archivist'),
    ]

    level_number = models.PositiveIntegerField(unique=True)
    title = models.CharField(max_length=160)
    subtitle = models.CharField(max_length=240, blank=True)
    difficulty = models.CharField(max_length=32, choices=DIFFICULTY_CHOICES, default='Novice')
    time_limit_seconds = models.PositiveIntegerField(default=120)
    base_points = models.PositiveIntegerField(default=400)
    encyclopedia_section = models.CharField(max_length=120, default='Historical Archives')
    story_paragraphs = models.JSONField(default=list)
    named_characters = models.JSONField(default=list)
    named_things = models.JSONField(default=list)
    default_clue = models.TextField(blank=True)

    class Meta:
        ordering = ['level_number']

    def __str__(self):
        return f"Level {self.level_number}: {self.title}"


class GameRoom(models.Model):
    code = models.CharField(max_length=12, unique=True, default=generate_room_code)
    title = models.CharField(max_length=160)
    hider_name = models.CharField(max_length=80)
    description = models.TextField(blank=True)
    is_public = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.code})"


class HiddenWord(models.Model):
    HIDING_TYPE_CHOICES = [
        ('under_word', 'Under Another Word'),
        ('between_lines', 'Between Lines'),
        ('on_top_word', 'On Top of Same Word'),
        ('inside_ascii_art', 'Inside Keyboard Art'),
        ('margin_fold', 'Archival Margin Fold'),
    ]

    room = models.ForeignKey(GameRoom, related_name='hidden_words', on_delete=models.CASCADE)
    level = models.ForeignKey(StoryLevel, related_name='hidden_words', on_delete=models.CASCADE)
    word = models.CharField(max_length=64)
    hiding_type = models.CharField(max_length=32, choices=HIDING_TYPE_CHOICES, default='under_word')
    paragraph_index = models.PositiveIntegerField(default=0)
    line_number = models.PositiveIntegerField(default=1)
    cover_word = models.CharField(max_length=64, blank=True)
    position_index = models.PositiveIntegerField(default=0)
    opening_clue = models.TextField()
    order_index = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['level__level_number', 'order_index', 'id']

    def __str__(self):
        return f"{self.word} in {self.room.code} L{self.level.level_number} ({self.hiding_type})"


class HintSpot(models.Model):
    room = models.ForeignKey(GameRoom, related_name='hint_spots', on_delete=models.CASCADE)
    level = models.ForeignKey(StoryLevel, related_name='hint_spots', on_delete=models.CASCADE)
    hidden_word = models.ForeignKey(
        HiddenWord, related_name='hints', on_delete=models.CASCADE, null=True, blank=True
    )
    hint_number = models.PositiveIntegerField(default=1)
    paragraph_index = models.PositiveIntegerField(default=0)
    line_number = models.PositiveIntegerField(default=1)
    indirect_hint = models.TextField()
    unlock_quarter = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ['level__level_number', 'hint_number', 'id']

    def __str__(self):
        return f"Hint #{self.hint_number} ({self.room.code} L{self.level.level_number})"


class PlayerAttempt(models.Model):
    ROLE_CHOICES = [
        ('seeker', 'Seeker'),
        ('hider', 'Hider'),
    ]

    room = models.ForeignKey(GameRoom, related_name='attempts', on_delete=models.CASCADE)
    player_name = models.CharField(max_length=80)
    role = models.CharField(max_length=16, choices=ROLE_CHOICES, default='seeker')
    current_level = models.PositiveIntegerField(default=1)
    total_points = models.IntegerField(default=0)
    total_time_seconds = models.PositiveIntegerField(default=0)
    found_words = models.JSONField(default=list)
    hints_used = models.PositiveIntegerField(default=0)
    hint_penalty_total = models.PositiveIntegerField(default=0)
    completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-total_points', 'total_time_seconds', '-updated_at']

    def __str__(self):
        return f"{self.player_name} ({self.role}) - {self.total_points} pts"
