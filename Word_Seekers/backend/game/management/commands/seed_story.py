from django.core.management.base import BaseCommand
from game.story_seed import ensure_seed_data


class Command(BaseCommand):
    help = 'Seeds the 4 Chronicle story levels and the default CHRONO game room.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Force update StoryLevel records even if they already exist.',
        )

    def handle(self, *args, **options):
        ensure_seed_data(force_update=options['force'])
        self.stdout.write(self.style.SUCCESS('Story levels and CHRONO room verified/seeded successfully.'))
