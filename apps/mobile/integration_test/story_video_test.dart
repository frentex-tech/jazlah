// Plays a story video with the real platform player (iOS AVFoundation, Android ExoPlayer); needs the network:
//   flutter test integration_test/story_video_test.dart --flavor dev --dart-define=USE_MOCKS=true -d <device>
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/stories/data/stories_repository.dart';
import 'package:jazlah/features/stories/domain/story.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/stories/presentation/story_viewer_screen.dart';
import 'package:jazlah/l10n/app_localizations.dart';
import 'package:video_player/video_player.dart';

/// Flutter's own sample clip (a 7 s MP4).
const _clip = 'https://flutter.github.io/assets-for-api-docs/assets/videos/butterfly.mp4';

class _OneVideo extends MockStoriesRepository {
  @override
  Future<List<Story>> groups() async => [
    Story(id: 'v', isVideo: true, mediaUrl: _clip, authorName: 'جزلة', createdAt: DateTime.now(), group: 'platform'),
  ];

  @override
  Future<CatalogPage<Story>> list({String? cursor, int limit = 20}) async => CatalogPage(await groups(), null);
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('a story video plays on the device for its own length', (t) async {
    await t.pumpWidget(
      ProviderScope(
        overrides: [
          storiesRepositoryProvider.overrideWithValue(_OneVideo()),
          featureFlagsProvider.overrideWith((_) async => {Feature.vendorStories}),
        ],
        child: const MaterialApp(
          locale: Locale('ar'),
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: StoryViewerScreen(initial: 0),
        ),
      ),
    );
    // The file loads over the network.
    VideoPlayer? player;
    for (var i = 0; i < 60 && player == null; i++) {
      await t.pump(const Duration(milliseconds: 500));
      player = find.byType(VideoPlayer).evaluate().map((e) => e.widget as VideoPlayer).firstOrNull;
    }
    expect(player, isNotNull, reason: 'the video loaded and shows');
    final c = player!.controller;
    expect(c.value.isInitialized, isTrue);
    expect(c.value.duration, greaterThan(const Duration(seconds: 3)));
    final at = c.value.position;
    // A short look: the 7.5 s clip must still be running (a long wait can see it end and the viewer close).
    await t.pump(const Duration(milliseconds: 500));
    await Future<void>.delayed(const Duration(milliseconds: 700));
    expect(c.value.isPlaying, isTrue);
    expect(c.value.position, greaterThan(at), reason: 'it plays');
    // The run's log shows what played.
    // ignore: avoid_print
    print('VIDEO OK: ${c.value.duration} at ${c.value.position}, ${c.value.size}');
  });
}
