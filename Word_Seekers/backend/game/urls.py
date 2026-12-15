from django.urls import path
from . import views

urlpatterns = [
    path('levels/', views.list_levels, name='list-levels'),
    path('rooms/', views.rooms_collection, name='rooms-collection'),
    path('rooms/<str:code>/', views.room_detail, name='room-detail'),
    path('rooms/<str:code>/hidden-words/', views.add_hidden_word, name='add-hidden-word'),
    path('rooms/<str:code>/hidden-words/<int:hw_id>/', views.delete_hidden_word, name='delete-hidden-word'),
    path('rooms/<str:code>/hints/', views.add_hint_spot, name='add-hint-spot'),
    path('rooms/<str:code>/hints/<int:hint_id>/', views.delete_hint_spot, name='delete-hint-spot'),
    path('validate-word/', views.validate_word_endpoint, name='validate-word'),
    path('attempts/start/', views.start_attempt, name='start-attempt'),
    path('attempts/<int:attempt_id>/check-spot/', views.check_spot, name='check-spot'),
    path('attempts/<int:attempt_id>/request-hint/', views.request_hint, name='request-hint'),
    path('attempts/<int:attempt_id>/shoutout/', views.submit_shoutout, name='submit-shoutout'),
    path('leaderboard/', views.leaderboard, name='leaderboard'),
]
