import math
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import StoryLevel, GameRoom, HiddenWord, HintSpot, PlayerAttempt
from .serializers import (
    StoryLevelSerializer,
    GameRoomSerializer,
    HiddenWordHiderSerializer,
    HiddenWordSeekerSerializer,
    HintSpotSerializer,
    PlayerAttemptSerializer,
)
from .story_seed import ensure_seed_data
from .validators import validate_named_single_word


def _get_quarter(elapsed_seconds, time_limit_seconds):
    if time_limit_seconds <= 0:
        return 1
    q_len = time_limit_seconds / 4.0
    if elapsed_seconds < q_len:
        return 1
    if elapsed_seconds < q_len * 2:
        return 2
    if elapsed_seconds < q_len * 3:
        return 3
    if elapsed_seconds <= time_limit_seconds:
        return 4
    return 5  # Overtime


@api_view(['GET'])
def list_levels(request):
    ensure_seed_data()
    levels = StoryLevel.objects.all().order_by('level_number')
    data = StoryLevelSerializer(levels, many=True).data
    prev_chars = None
    for item in data:
        cur_chars = item['named_characters_count']
        if prev_chars and prev_chars > 0:
            item['character_growth_ratio'] = round(cur_chars / prev_chars, 2)
        else:
            item['character_growth_ratio'] = None
        prev_chars = cur_chars
    return Response(data)


@api_view(['GET', 'POST'])
def rooms_collection(request):
    ensure_seed_data()
    if request.method == 'GET':
        rooms = GameRoom.objects.all()
        return Response(GameRoomSerializer(rooms, many=True).data)

    title = (request.data.get('title') or '').strip()
    hider_name = (request.data.get('hider_name') or '').strip()
    description = (request.data.get('description') or '').strip()
    is_public = bool(request.data.get('is_public', True))

    if not title or not hider_name:
        return Response(
            {'error': 'Room title and hider name are required.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    room = GameRoom.objects.create(
        title=title,
        hider_name=hider_name,
        description=description,
        is_public=is_public,
    )
    # Record Hider participation on leaderboard/roster if desired
    PlayerAttempt.objects.create(
        room=room,
        player_name=hider_name,
        role='hider',
        current_level=1,
        total_points=0,
        total_time_seconds=0,
        found_words=[],
        hints_used=0,
        completed=True,
    )
    return Response(GameRoomSerializer(room).data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
def room_detail(request, code):
    room = get_object_or_404(GameRoom, code__iexact=code.strip())
    mode = request.query_params.get('mode', 'seeker')

    hidden_words = room.hidden_words.select_related('level').all()
    hints = room.hint_spots.select_related('level', 'hidden_word').all()

    if mode == 'hider':
        hw_data = HiddenWordHiderSerializer(hidden_words, many=True).data
        hint_data = HintSpotSerializer(hints, many=True).data
    else:
        hw_data = HiddenWordSeekerSerializer(hidden_words, many=True).data
        # In seeker mode, do not expose the full hint text up front; expose metadata
        hint_data = [
            {
                'id': h.id,
                'level_number': h.level.level_number,
                'hidden_word_id': h.hidden_word_id,
                'hint_number': h.hint_number,
                'paragraph_index': h.paragraph_index,
                'line_number': h.line_number,
                'unlock_quarter': h.unlock_quarter,
            }
            for h in hints
        ]

    return Response({
        'room': GameRoomSerializer(room).data,
        'hidden_words': hw_data,
        'hints': hint_data,
        'max_hints': 10,
    })


@api_view(['POST'])
def validate_word_endpoint(request):
    word = request.data.get('word', '')
    level_number = request.data.get('level_number')
    story_level = None
    if level_number is not None:
        story_level = StoryLevel.objects.filter(level_number=level_number).first()
    ok, result = validate_named_single_word(word, story_level)
    return Response({'valid': ok, 'result': result})


@api_view(['POST'])
def add_hidden_word(request, code):
    room = get_object_or_404(GameRoom, code__iexact=code.strip())
    level_number = request.data.get('level_number')
    story_level = get_object_or_404(StoryLevel, level_number=level_number)

    raw_word = request.data.get('word', '')
    ok, cleaned_or_err = validate_named_single_word(raw_word, story_level)
    if not ok:
        return Response({'error': cleaned_or_err}, status=status.HTTP_400_BAD_REQUEST)

    hiding_type = request.data.get('hiding_type', 'under_word')
    valid_types = {c[0] for c in HiddenWord.HIDING_TYPE_CHOICES}
    if hiding_type not in valid_types:
        return Response({'error': 'Invalid hiding type.'}, status=status.HTTP_400_BAD_REQUEST)

    paragraph_index = int(request.data.get('paragraph_index', 0))
    line_number = int(request.data.get('line_number', 1))
    position_index = int(request.data.get('position_index', 0))
    cover_word = (request.data.get('cover_word') or '').strip()
    opening_clue = (request.data.get('opening_clue') or '').strip()

    if hiding_type == 'under_word' and not cover_word:
        return Response(
            {'error': 'Please choose or enter a cover word to sit on top of your hidden word.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if hiding_type == 'on_top_word' and not cover_word:
        cover_word = cleaned_or_err
    if not opening_clue:
        opening_clue = f"A named entity of Level {story_level.level_number} linked to the chronicle."

    existing_count = HiddenWord.objects.filter(room=room, level=story_level).count()
    hw = HiddenWord.objects.create(
        room=room,
        level=story_level,
        word=cleaned_or_err,
        hiding_type=hiding_type,
        paragraph_index=paragraph_index,
        line_number=line_number,
        cover_word=cover_word,
        position_index=position_index,
        opening_clue=opening_clue,
        order_index=existing_count + 1,
    )
    return Response(HiddenWordHiderSerializer(hw).data, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
def delete_hidden_word(request, code, hw_id):
    room = get_object_or_404(GameRoom, code__iexact=code.strip())
    hw = get_object_or_404(HiddenWord, id=hw_id, room=room)
    hw.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
def add_hint_spot(request, code):
    room = get_object_or_404(GameRoom, code__iexact=code.strip())
    current_count = HintSpot.objects.filter(room=room).count()
    if current_count >= 10:
        return Response(
            {'error': 'Hiders can leave hints in up to 10 places per room. Delete an existing hint first.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    level_number = request.data.get('level_number')
    story_level = get_object_or_404(StoryLevel, level_number=level_number)
    hidden_word_id = request.data.get('hidden_word_id')
    hidden_word = None
    if hidden_word_id:
        hidden_word = HiddenWord.objects.filter(id=hidden_word_id, room=room).first()

    indirect_hint = (request.data.get('indirect_hint') or '').strip()
    if not indirect_hint:
        return Response({'error': 'Indirect hint text is required.'}, status=status.HTTP_400_BAD_REQUEST)

    paragraph_index = int(request.data.get('paragraph_index', hidden_word.paragraph_index if hidden_word else 0))
    line_number = int(request.data.get('line_number', hidden_word.line_number if hidden_word else 1))
    unlock_quarter = max(1, min(4, int(request.data.get('unlock_quarter', 1))))

    hint = HintSpot.objects.create(
        room=room,
        level=story_level,
        hidden_word=hidden_word,
        hint_number=current_count + 1,
        paragraph_index=paragraph_index,
        line_number=line_number,
        indirect_hint=indirect_hint,
        unlock_quarter=unlock_quarter,
    )
    return Response(HintSpotSerializer(hint).data, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
def delete_hint_spot(request, code, hint_id):
    room = get_object_or_404(GameRoom, code__iexact=code.strip())
    hint = get_object_or_404(HintSpot, id=hint_id, room=room)
    hint.delete()
    # Renumber remaining hints 1..N
    for idx, h in enumerate(HintSpot.objects.filter(room=room).order_by('id'), start=1):
        if h.hint_number != idx:
            h.hint_number = idx
            h.save(update_fields=['hint_number'])
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
def start_attempt(request):
    room_code = (request.data.get('room_code') or 'CHRONO').strip()
    player_name = (request.data.get('player_name') or '').strip()
    if not player_name:
        return Response({'error': 'Please enter your seeker name.'}, status=status.HTTP_400_BAD_REQUEST)

    room = get_object_or_404(GameRoom, code__iexact=room_code)
    if room.hidden_words.count() == 0:
        return Response(
            {'error': 'This room does not have any hidden words placed yet! Ask a Hider to hide words first.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    first_level = (
        room.hidden_words.values_list('level__level_number', flat=True)
        .order_by('level__level_number')
        .first()
    ) or 1

    attempt = PlayerAttempt.objects.create(
        room=room,
        player_name=player_name,
        role='seeker',
        current_level=first_level,
        total_points=0,
        total_time_seconds=0,
        found_words=[],
        hints_used=0,
        hint_penalty_total=0,
        completed=False,
    )
    return Response(PlayerAttemptSerializer(attempt).data, status=status.HTTP_201_CREATED)


@api_view(['POST'])
def check_spot(request, attempt_id):
    """
    Called when a seeker clicks a word or hiding spot (turns it blue) or moves to a line.
    Evaluates whether the spot conceals an unfound word AND whether the player is within 5 lines
    to offer a proximity hint choice.
    """
    attempt = get_object_or_404(PlayerAttempt, id=attempt_id)
    level_number = int(request.data.get('level_number', attempt.current_level))
    line_number = int(request.data.get('line_number', 1))
    spot_id = request.data.get('spot_id')
    elapsed_seconds = float(request.data.get('elapsed_seconds', 0))
    used_hint_ids = set(request.data.get('used_hint_ids', []))

    story_level = get_object_or_404(StoryLevel, level_number=level_number)
    found_ids = {fw.get('hidden_word_id') for fw in (attempt.found_words or [])}

    unfound_words = list(
        HiddenWord.objects.filter(room=attempt.room, level=story_level).exclude(id__in=found_ids)
    )

    is_spot_hit = False
    matched_word_obj = None
    if spot_id is not None:
        for hw in unfound_words:
            if hw.id == int(spot_id):
                is_spot_hit = True
                matched_word_obj = hw
                break

    min_distance = 999
    nearest_hw = None
    for hw in unfound_words:
        dist = abs(hw.line_number - line_number)
        if dist < min_distance:
            min_distance = dist
            nearest_hw = hw

    within_five_lines = min_distance <= 5 and nearest_hw is not None

    # Check if an unused hint is available near this line or unlocked by current quarter
    current_quarter = _get_quarter(elapsed_seconds, story_level.time_limit_seconds)
    hints_qs = HintSpot.objects.filter(room=attempt.room, level=story_level).exclude(id__in=used_hint_ids)

    offered_hint = None
    if within_five_lines and nearest_hw is not None:
        # Prefer hint linked to the nearest word or within 5 lines
        candidate = hints_qs.filter(hidden_word=nearest_hw).first() or hints_qs.filter(
            line_number__gte=max(1, line_number - 5),
            line_number__lte=line_number + 5,
        ).first() or hints_qs.first()
        if candidate:
            offered_hint = {
                'id': candidate.id,
                'hint_number': candidate.hint_number,
                'penalty_points': max(25, round(story_level.base_points * 0.12)),
                'reason': 'within_5_lines',
            }

    # Also surface any time-quarter hint available
    quarter_hint = hints_qs.filter(unlock_quarter__lte=current_quarter).first()
    quarter_hint_offer = None
    if quarter_hint:
        quarter_hint_offer = {
            'id': quarter_hint.id,
            'hint_number': quarter_hint.hint_number,
            'penalty_points': max(25, round(story_level.base_points * 0.12)),
            'unlock_quarter': quarter_hint.unlock_quarter,
        }

    notice = ''
    notice_type = 'info'
    if spot_id is not None:
        if is_spot_hit:
            notice = (
                f"Spot locked in BLUE (Line {line_number})! Strong resonance detected here — "
                "type the named word in the bottom-corner Shoutout Box and click SHOUT!"
            )
            notice_type = 'success'
        elif within_five_lines:
            notice = (
                f"Selected blue at Line {line_number}. Not quite the exact hiding spot, "
                f"but you are warm — within {min_distance} line(s) of a hidden word!"
            )
            notice_type = 'warning'
        else:
            notice = f"Selected blue at Line {line_number}. Cold signal — keep exploring the story and keyboard art."
            notice_type = 'neutral'

    return Response({
        'is_spot_hit': is_spot_hit,
        'proximity_lines': min_distance if nearest_hw else None,
        'within_five_lines': within_five_lines,
        'offered_hint': offered_hint,
        'quarter_hint_offer': quarter_hint_offer,
        'current_quarter': current_quarter,
        'notice': notice,
        'notice_type': notice_type,
    })


@api_view(['POST'])
def request_hint(request, attempt_id):
    attempt = get_object_or_404(PlayerAttempt, id=attempt_id)
    hint_id = request.data.get('hint_id')
    level_number = int(request.data.get('level_number', attempt.current_level))

    story_level = get_object_or_404(StoryLevel, level_number=level_number)
    if hint_id:
        hint = get_object_or_404(HintSpot, id=hint_id, room=attempt.room)
    else:
        used_ids = set(request.data.get('used_hint_ids', []))
        hint = (
            HintSpot.objects.filter(room=attempt.room, level=story_level)
            .exclude(id__in=used_ids)
            .first()
        )
        if not hint:
            return Response({'error': 'No remaining hints available for this level.'}, status=status.HTTP_404_NOT_FOUND)

    penalty = max(25, round(story_level.base_points * 0.12))
    attempt.hints_used += 1
    attempt.hint_penalty_total += penalty
    attempt.total_points = max(0, attempt.total_points - penalty)
    attempt.save(update_fields=['hints_used', 'hint_penalty_total', 'total_points', 'updated_at'])

    return Response({
        'hint': HintSpotSerializer(hint).data,
        'penalty_applied': penalty,
        'attempt': PlayerAttemptSerializer(attempt).data,
    })


@api_view(['POST'])
def submit_shoutout(request, attempt_id):
    attempt = get_object_or_404(PlayerAttempt, id=attempt_id)
    spot_id = request.data.get('spot_id')
    shouted_word = (request.data.get('shouted_word') or '').strip()
    level_number = int(request.data.get('level_number', attempt.current_level))
    elapsed_level_seconds = max(1, int(round(float(request.data.get('elapsed_level_seconds', 10)))))
    total_elapsed_seconds = max(1, int(round(float(request.data.get('total_elapsed_seconds', elapsed_level_seconds)))))

    if not spot_id:
        return Response(
            {'correct': False, 'message': 'Click a word or hiding spot so it turns BLUE before shouting!'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not shouted_word:
        return Response(
            {'correct': False, 'message': 'Type the hidden word into the Shoutout Box first!'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    story_level = get_object_or_404(StoryLevel, level_number=level_number)
    found_ids = {fw.get('hidden_word_id') for fw in (attempt.found_words or [])}

    # Check if clicked spot is actually one of the unfound hidden spots
    try:
        hw = HiddenWord.objects.get(id=int(spot_id), room=attempt.room, level=story_level)
    except (HiddenWord.DoesNotExist, ValueError):
        return Response({
            'correct': False,
            'message': 'Wrong spot! That blue selection does not conceal a hidden word in this level.',
            'attempt': PlayerAttemptSerializer(attempt).data,
        })

    if hw.id in found_ids:
        return Response({
            'correct': False,
            'message': f"'{hw.word}' has already been found!",
            'attempt': PlayerAttemptSerializer(attempt).data,
        })

    if hw.word.lower() != shouted_word.lower():
        return Response({
            'correct': False,
            'message': f"Wrong shoutout! '{shouted_word}' is not the word hidden at this blue spot.",
            'attempt': PlayerAttemptSerializer(attempt).data,
        })

    # Correct find! Compute quarter-time scoring
    quarter = _get_quarter(elapsed_level_seconds, story_level.time_limit_seconds)
    quarter_bonus_map = {1: 0.50, 2: 0.35, 3: 0.20, 4: 0.05, 5: -0.15}
    bonus_ratio = quarter_bonus_map.get(quarter, 0.0)
    points_earned = max(50, round(story_level.base_points * (1.0 + bonus_ratio)))

    found_list = list(attempt.found_words or [])
    found_list.append({
        'hidden_word_id': hw.id,
        'word': hw.word,
        'level': level_number,
        'hiding_type': hw.hiding_type,
        'points_earned': points_earned,
        'quarter': quarter,
        'time_taken': elapsed_level_seconds,
    })

    attempt.found_words = found_list
    attempt.total_points += points_earned
    attempt.total_time_seconds = total_elapsed_seconds

    # Determine if this level is now complete and what the next level with hidden words is
    updated_found_ids = {fw['hidden_word_id'] for fw in found_list}
    remaining_in_level = HiddenWord.objects.filter(room=attempt.room, level=story_level).exclude(
        id__in=updated_found_ids
    ).count()

    level_cleared = remaining_in_level == 0
    next_level = level_number
    completed = False

    if level_cleared:
        next_lvl_obj = (
            HiddenWord.objects.filter(room=attempt.room, level__level_number__gt=level_number)
            .exclude(id__in=updated_found_ids)
            .values_list('level__level_number', flat=True)
            .order_by('level__level_number')
            .first()
        )
        if next_lvl_obj:
            next_level = next_lvl_obj
            attempt.current_level = next_level
        else:
            completed = True
            attempt.completed = True

    attempt.save()

    quarter_label = f"Q{quarter}" if quarter <= 4 else "Overtime"
    return Response({
        'correct': True,
        'found_word': hw.word,
        'points_earned': points_earned,
        'quarter': quarter,
        'quarter_label': quarter_label,
        'level_cleared': level_cleared,
        'next_level': next_level,
        'completed': completed,
        'message': (
            f"SHOUTOUT VERIFIED! '{hw.word}' discovered in {quarter_label} (+{points_earned} pts)!"
        ),
        'attempt': PlayerAttemptSerializer(attempt).data,
    })


@api_view(['GET'])
def leaderboard(request):
    ensure_seed_data()
    room_code = request.query_params.get('room_code')
    role = request.query_params.get('role')

    qs = PlayerAttempt.objects.select_related('room').all()
    if room_code:
        qs = qs.filter(room__code__iexact=room_code.strip())
    if role in ('seeker', 'hider'):
        qs = qs.filter(role=role)

    qs = qs.order_by('-total_points', 'total_time_seconds', '-updated_at')[:100]
    return Response(PlayerAttemptSerializer(qs, many=True).data)
