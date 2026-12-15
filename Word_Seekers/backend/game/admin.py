from django.contrib import admin
from .models import StoryLevel, GameRoom, HiddenWord, HintSpot, PlayerAttempt

admin.site.register(StoryLevel)
admin.site.register(GameRoom)
admin.site.register(HiddenWord)
admin.site.register(HintSpot)
admin.site.register(PlayerAttempt)
