import re

GRAMMAR_AND_PRONOUN_WORDS = {
    # Pronouns
    'i', 'me', 'my', 'mine', 'myself',
    'you', 'your', 'yours', 'yourself', 'yourselves',
    'he', 'him', 'his', 'himself',
    'she', 'her', 'hers', 'herself',
    'it', 'its', 'itself',
    'we', 'us', 'our', 'ours', 'ourselves',
    'they', 'them', 'their', 'theirs', 'themselves',
    'who', 'whom', 'whose', 'which', 'what', 'that', 'this', 'these', 'those',
    'anyone', 'anybody', 'anything', 'everyone', 'everybody', 'everything',
    'someone', 'somebody', 'something', 'noone', 'nobody', 'nothing',
    # Articles, conjunctions, prepositions, auxiliaries, common grammar words
    'a', 'an', 'the',
    'and', 'or', 'but', 'nor', 'for', 'yet', 'so', 'because', 'although', 'though', 'while', 'whereas',
    'in', 'on', 'at', 'by', 'to', 'from', 'with', 'of', 'as', 'into', 'onto', 'upon', 'under', 'over',
    'above', 'below', 'between', 'among', 'through', 'during', 'before', 'after', 'since', 'until',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am',
    'have', 'has', 'had', 'having',
    'do', 'does', 'did', 'doing',
    'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'can', 'could',
    'not', 'no', 'yes', 'if', 'then', 'else', 'when', 'where', 'why', 'how',
    'all', 'any', 'some', 'each', 'every', 'few', 'many', 'much', 'more', 'most', 'other', 'another',
    'such', 'only', 'own', 'same', 'than', 'too', 'very', 'just', 'now', 'here', 'there',
}


def validate_named_single_word(raw_word, story_level=None):
    """
    Validates that a hidden word is:
    1. Strictly 1 whole alphabetic word (no spaces, hyphens, or multi-word phrases).
    2. Not a grammar word or pronoun.
    3. A named thing/character present in the story level (if story_level is supplied).
    Returns (is_valid, cleaned_word_or_error_message).
    """
    if not raw_word or not isinstance(raw_word, str):
        return False, "Word is required."

    cleaned = raw_word.strip()
    if not re.fullmatch(r'[A-Za-z]+', cleaned):
        return False, "Hidden word must be exactly 1 whole word using letters only (no spaces, punctuation, or phrases)."

    if cleaned.lower() in GRAMMAR_AND_PRONOUN_WORDS:
        return False, f"'{cleaned}' is a grammar word or pronoun. Pick a named character, place, or artifact."

    if story_level is not None:
        valid_named = set()
        for ch in (story_level.named_characters or []):
            valid_named.add(ch.lower())
        for thing in (story_level.named_things or []):
            word_val = thing.get('word') if isinstance(thing, dict) else str(thing)
            if word_val:
                valid_named.add(word_val.lower())

        if cleaned.lower() not in valid_named:
            return False, (
                f"'{cleaned}' is not in Level {story_level.level_number}'s named things/characters catalog. "
                "Please choose a named word from the story."
            )

        # Return canonical casing from story catalog
        for ch in (story_level.named_characters or []):
            if ch.lower() == cleaned.lower():
                return True, ch
        for thing in (story_level.named_things or []):
            word_val = thing.get('word') if isinstance(thing, dict) else str(thing)
            if word_val and word_val.lower() == cleaned.lower():
                return True, word_val

    return True, cleaned
