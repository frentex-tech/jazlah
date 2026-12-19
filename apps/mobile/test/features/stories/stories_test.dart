import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/stories/data/stories_repository.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/stories/presentation/stories_screen.dart';
import 'package:jazlah/features/stories/presentation/story_viewer_screen.dart';
import 'package:jazlah/features/stories/presentation/story_widgets.dart';
import 'package:jazlah/l10n/app_localizations_ar.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/fake_video.dart';
import '../../helpers/pump_screen.dart';

/// Pickup stories (#374) on the real wiring: ApiStoriesRepository over GET /v1/public/stories
/// (PublicStoryPageResponseDto).

Map<String, Object?> _story(String id, String author, {String? caption, String kind = 'photo', String? url}) => {
  'id': id,
  'mediaKind': kind,
  'mediaUrl': url, // none by default (no network in tests): the sand placeholder shows
  'durationMs': null,
  'authorType': 'customer',
  'link': null,
  'publishedAt': '2026-12-19T07:00:00.000Z',
  'expiresAt': '2026-12-20T07:00:00.000Z',
  'authorName': author,
  'caption': caption,
  'vendor': {'id': 'v1', 'name': ar('ملحمة النخبة', 'Al Nokhba'), 'logoUrl': null},
  'createdAt': DateTime.now().toUtc().subtract(const Duration(hours: 2)).toIso8601String(),
  'authorType': 'customer',
  'durationMs': kind == 'video' ? 12000 : null,
  'link': null,
  'publishedAt': DateTime.now().toUtc().subtract(const Duration(hours: 2)).toIso8601String(),
  'expiresAt': DateTime.now().toUtc().add(const Duration(hours: 22)).toIso8601String(),
};

/// Build 4's list, and the bar's groups (`vendorStories`): stories by the same author in a row form one group.
FakeHttp _server(List<Map<String, Object?>> stories) => FakeHttp(
  (r) => switch (r.path) {
    '/v1/public/stories' => {'items': stories, 'nextCursor': null},
    '/v1/public/stories/groups' => {
      'items': [
        for (final (i, s) in stories.indexed)
          if (i == 0 || stories[i - 1]['authorName'] != s['authorName'])
            {
              'key': 'customer:${s['authorName']}',
              'authorType': s['authorType'],
              'authorName': s['authorName'],
              'vendor': s['vendor'],
              'stories': [
                for (final t in stories.skip(i).takeWhile((t) => t['authorName'] == s['authorName'])) t,
              ],
            },
      ],
    },
    _ when r.path.endsWith('/views') => const HttpAnswer(204, ''),
    _ => null,
  },
);

final List<Map<String, Object?>> _three = [
  _story('s1', 'أم فهد', caption: 'مفطح العزيمة'),
  _story('s2', 'سعد', caption: 'ريب آي للعشاء'),
  _story('s3', 'خالد', kind: 'video'),
];

/// The viewer opened on [index], with the screen it came from under it.
Future<void> _pumpViewer(
  WidgetTester t,
  FakeHttp http, {
  int index = 0,
  Set<Feature> flags = const {},
  StoriesRepository? repo,
}) async {
  await t.pumpScreen(
    Builder(
      builder: (context) => TextButton(
        onPressed: () => context.push('/stories/view/$index'),
        child: const Text('open'),
      ),
    ),
    overrides: [apiOn(http), if (repo != null) storiesRepositoryProvider.overrideWithValue(repo)],
    routes: [
      GoRoute(
        path: '/stories/view/:index',
        builder: (_, s) => StoryViewerScreen(initial: int.parse(s.pathParameters['index']!)),
      ),
    ],
    flags: flags,
  );
  await t.tap(find.text('open'));
  await t.pump();
  await t.pump(const Duration(milliseconds: 500));
  await t.pump(); // the progress ticker's first frame
}

/// The viewer's label for the story on screen («قصة X، 1 من 2»).
Finder _storyLabel(String label) => find.byWidgetPredicate((w) => w is Semantics && w.properties.label == label);

/// The API's stories, recording each view the viewer counts (the route itself: story_post_test).
class _Counting extends ApiStoriesRepository {
  _Counting(FakeHttp http)
    : super(JazlaApi(dio: Dio(BaseOptions(baseUrl: 'http://api.test'))..httpClientAdapter = http));

  final viewed = <String>[];

  @override
  Future<void> view(String id) async => viewed.add(id);
}

void main() {
  testWidgets('the stories screen lists every story with its author and caption', (t) async {
    final http = _server(_three);
    await t.pumpScreen(const StoriesScreen(), overrides: [apiOn(http)]);
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('قصص الاستلام'), findsOneWidget);
    expect(find.text('أم فهد'), findsOneWidget);
    expect(find.text('ريب آي للعشاء'), findsOneWidget);
    expect(http.to('/v1/public/stories').single.queryParameters['limit'], 30);
  });

  testWidgets('no stories: the empty state', (t) async {
    await t.pumpScreen(const StoriesScreen(), overrides: [apiOn(_server([]))]);
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('لا توجد قصص بعد'), findsOneWidget);
  });

  testWidgets('a failure: the error state, whose retry reloads', (t) async {
    var fail = true;
    final http = FakeHttp(
      (r) => fail ? apiError(500, 'INTERNAL') : {'items': _three, 'nextCursor': null},
    );
    await t.pumpScreen(const StoriesScreen(), overrides: [apiOn(http)]);
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('تعذّر تحميل القصص'), findsOneWidget);
    fail = false;
    await t.tap(find.text('إعادة المحاولة'));
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('أم فهد'), findsOneWidget);
  });

  testWidgets('the viewer runs on its own, and a tap on either side moves between stories', (t) async {
    await _pumpViewer(t, _server(_three));
    expect(find.text('مفطح العزيمة'), findsOneWidget);
    expect(find.text('قبل ساعتين · ملحمة النخبة'), findsOneWidget);

    await t.pump(StoryViewerScreen.duration + const Duration(milliseconds: 100)); // the first story ends
    await t.pump();
    expect(find.text('ريب آي للعشاء'), findsOneWidget);

    await t.tapAt(const Offset(370, 400)); // RTL: the right is the start side, back
    await t.pump();
    expect(find.text('مفطح العزيمة'), findsOneWidget);

    await t.tapAt(const Offset(40, 400)); // the end side: next
    await t.pump();
    expect(find.text('ريب آي للعشاء'), findsOneWidget);
  });

  testWidgets('holding pauses the story; the last one closes the viewer when it ends', (t) async {
    await _pumpViewer(t, _server(_three), index: 2);
    final gesture = await t.startGesture(const Offset(200, 400));
    await t.pump(const Duration(seconds: 1)); // long press recognised
    await t.pump(StoryViewerScreen.duration * 2);
    expect(find.byType(StoryViewerScreen), findsOneWidget); // paused: still open
    await gesture.up();
    await t.pump(StoryViewerScreen.duration);
    await t.pumpAndSettle();
    expect(find.byType(StoryViewerScreen), findsNothing);
    expect(find.text('open'), findsOneWidget);
  });

  group('grouped (vendorStories on)', () {
    // The bar skips a story without its file: these point at a bundled photo.
    const photo = 'assets/images/cuts.jpg';
    Map<String, Object?> offer(String id, Map<String, Object?> link) => {
      ..._story(id, 'ملحمة النخبة', caption: 'عرض $id', url: photo),
      'authorType': 'vendor',
      'link': link,
    };
    final stories = [
      offer('v1', {'kind': 'product', 'id': 'p9'}),
      offer('v2', {'kind': 'store', 'id': 'v1'}),
      _story('c1', 'خالد', caption: 'شوي الاستراحة', url: photo),
    ];

    testWidgets('home shows one circle per author, opening its first story', (t) async {
      await t.pumpScreen(const StoryRow(), overrides: [apiOn(_server(stories))], flags: {Feature.vendorStories});
      await t.pump(const Duration(milliseconds: 500));
      expect(find.bySemanticsLabel('ملحمة النخبة'), findsOneWidget);
      expect(find.bySemanticsLabel('خالد'), findsOneWidget);
      await t.tap(find.bySemanticsLabel('خالد'));
      await t.pumpAndSettle();
      expect(find.text('route:/stories/view/2'), findsOneWidget);
    });

    testWidgets("the bars are the author's; each story is counted once; the link opens the product", (t) async {
      final http = _server(stories);
      final repo = _Counting(http);
      await _pumpViewer(t, http, flags: {Feature.vendorStories}, repo: repo);
      expect(_storyLabel('قصة ملحمة النخبة، 1 من 2'), findsOneWidget);
      expect(repo.viewed, ['v1']);
      await t.tapAt(const Offset(40, 400)); // next
      await t.pump();
      expect(_storyLabel('قصة ملحمة النخبة، 2 من 2'), findsOneWidget);
      await t.tapAt(const Offset(370, 400)); // back
      await t.pump();
      expect(repo.viewed, ['v1', 'v2'], reason: 'once per open of the viewer');
      await t.tap(find.bySemanticsLabel('عرض المنتج: ملحمة النخبة'));
      await t.pumpAndSettle();
      expect(find.text('route:/product/p9'), findsOneWidget);
    });

    testWidgets('a store link opens that store', (t) async {
      await _pumpViewer(t, _server(stories), index: 1, flags: {Feature.vendorStories});
      await t.tap(find.bySemanticsLabel('زيارة المتجر: ملحمة النخبة'));
      await t.pumpAndSettle();
      expect(find.text('route:/home/store/v1'), findsOneWidget);
    });

    testWidgets('build 4 ignores groups: no views, every story on one strip', (t) async {
      final http = _server(stories);
      final repo = _Counting(http);
      await _pumpViewer(t, http, repo: repo);
      expect(_storyLabel('قصة ملحمة النخبة، 1 من 3'), findsOneWidget);
      expect(http.to('/v1/public/stories/groups'), isEmpty);
      expect(repo.viewed, isEmpty);
      expect(find.text('عرض المنتج'), findsNothing, reason: 'build 4 keeps the store card');
    });
  });

  group('video (vendorStories on)', () {
    const clip = 'https://media.test/s3.mp4';
    final stories = [_story('s1', 'أم فهد'), _story('s2', 'سعد'), _story('s3', 'خالد', kind: 'video', url: clip)];

    testWidgets('the next video loads ahead, then plays for its own length; holding pauses it', (t) async {
      final video = installFakeVideo();
      await _pumpViewer(t, _server(stories), index: 1, flags: {Feature.vendorStories});
      expect(video.created, [clip], reason: 'loaded while the story before it shows');
      await t.pump(StoryViewerScreen.duration + const Duration(milliseconds: 100));
      await t.pump();
      expect(video.created, hasLength(1), reason: 'the loaded player is the one that plays');
      expect(video.calls, contains('play 0'));
      expect(find.text('فيديو: يُعرض في التحديث القادم'), findsNothing);

      final gesture = await t.startGesture(const Offset(200, 400));
      await t.pump(const Duration(seconds: 1));
      expect(video.calls.last, 'pause 0');
      await t.pump(const Duration(seconds: 30));
      expect(find.byType(StoryViewerScreen), findsOneWidget, reason: 'paused');
      await gesture.up();
      await t.pump(const Duration(seconds: 6));
      expect(find.byType(StoryViewerScreen), findsOneWidget, reason: 'a 12 s video outlasts a photo story');
      await t.pump(const Duration(seconds: 7));
      await t.pumpAndSettle();
      expect(find.byType(StoryViewerScreen), findsNothing);
      // The player's own dispose finishes on real async work.
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
      expect(video.calls, contains('dispose 0'));
    });

    testWidgets('a video that will not load shows its mark for the usual time', (t) async {
      final video = installFakeVideo(failing: {clip});
      await _pumpViewer(t, _server(stories), index: 2, flags: {Feature.vendorStories});
      await t.pump();
      expect(video.calls.where((c) => c.startsWith('play')), isEmpty);
      await t.pump(StoryViewerScreen.duration + const Duration(milliseconds: 100));
      await t.pumpAndSettle();
      expect(find.byType(StoryViewerScreen), findsNothing);
    });

    testWidgets('with the flag off nothing plays (build 4)', (t) async {
      final video = installFakeVideo();
      await _pumpViewer(t, _server(stories), index: 1);
      await t.pump(StoryViewerScreen.duration + const Duration(milliseconds: 100));
      await t.pump();
      expect(video.created, isEmpty);
      expect(find.text('فيديو: يُعرض في التحديث القادم'), findsOneWidget);
    });
  });

  testWidgets('a swipe down closes the viewer', (t) async {
    await _pumpViewer(t, _server(_three));
    await t.fling(find.byType(StoryViewerScreen), const Offset(0, 300), 1200);
    await t.pumpAndSettle();
    expect(find.byType(StoryViewerScreen), findsNothing);
  });

  testWidgets('the store card opens the store', (t) async {
    await _pumpViewer(t, _server(_three));
    await t.tap(find.bySemanticsLabel('زيارة المتجر: ملحمة النخبة'));
    await t.pumpAndSettle();
    expect(find.text('route:/home/store/v1'), findsOneWidget);
  });

  testWidgets('opened alone (a deep link), close goes home instead of doing nothing', (t) async {
    await t.pumpScreen(const StoryViewerScreen(initial: 0), overrides: [apiOn(_server(_three))]);
    await t.pump(const Duration(milliseconds: 500));
    await t.tap(find.bySemanticsLabel('إغلاق'));
    await t.pumpAndSettle();
    expect(find.text('route:/home'), findsOneWidget);
  });

  testWidgets('no stories: the viewer says so and offers close, not an endless spinner', (t) async {
    await _pumpViewer(t, _server([]));
    expect(find.text('لا توجد قصص بعد'), findsOneWidget);
    await t.tap(find.text('إغلاق'));
    await t.pumpAndSettle();
    expect(find.text('open'), findsOneWidget);
  });

  testWidgets('English: the left side goes back, the right side goes on', (t) async {
    await t.pumpScreen(
      Builder(
        builder: (context) => TextButton(onPressed: () => context.push('/stories/view/1'), child: const Text('open')),
      ),
      prefs: {'locale': 'en'},
      overrides: [apiOn(_server(_three))],
      routes: [GoRoute(path: '/stories/view/:index', builder: (_, s) => const StoryViewerScreen(initial: 1))],
    );
    await t.tap(find.text('open'));
    await t.pump();
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('ريب آي للعشاء'), findsOneWidget);
    await t.tapAt(const Offset(20, 400));
    await t.pump();
    expect(find.text('مفطح العزيمة'), findsOneWidget);
    await t.tapAt(const Offset(300, 400));
    await t.pump();
    expect(find.text('ريب آي للعشاء'), findsOneWidget);
  });

  testWidgets('with a screen reader the story stands still; next and previous are actions', (t) async {
    final semantics = t.ensureSemantics();
    t.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(accessibleNavigation: true);
    addTearDown(t.platformDispatcher.clearAccessibilityFeaturesTestValue);
    await _pumpViewer(t, _server(_three));
    await t.pump(StoryViewerScreen.duration * 2);
    expect(find.text('مفطح العزيمة'), findsOneWidget); // no auto-advance

    t.semantics.performAction(find.semantics.byLabel(RegExp('قصة أم فهد، 1 من 3')), SemanticsAction.increase);
    await t.pump();
    expect(find.text('ريب آي للعشاء'), findsOneWidget);
    semantics.dispose();
  });

  testWidgets('home shows the story row when there are stories; a ring opens the viewer', (t) async {
    await t.pumpScreen(
      const Scaffold(body: StoryRow()),
      overrides: [apiOn(_server(_three))],
      routes: [GoRoute(path: '/stories/view/:index', builder: (_, s) => Text('viewer ${s.pathParameters['index']}'))],
    );
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('قصص الاستلام'), findsOneWidget);
    await t.tap(find.bySemanticsLabel('سعد'));
    await t.pumpAndSettle();
    expect(find.text('viewer 1'), findsOneWidget);
  });

  testWidgets('a failed stories call hides the row', (t) async {
    await t.pumpScreen(const Scaffold(body: StoryRow()), overrides: [apiOn(FakeHttp((_) => apiError(500, 'X')))]);
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('قصص الاستلام'), findsNothing);
  });

  test('how long ago, in Arabic', () {
    final l10n = AppLocalizationsAr();
    final now = DateTime(2026, 11, 30, 12);
    expect(storyAgo(l10n, now.subtract(const Duration(minutes: 1)), now: now), 'قبل دقيقة');
    expect(storyAgo(l10n, now.subtract(const Duration(hours: 2)), now: now), 'قبل ساعتين');
    expect(storyAgo(l10n, now.subtract(const Duration(hours: 5)), now: now), 'قبل 5 ساعات');
    expect(storyAgo(l10n, now.subtract(const Duration(days: 11)), now: now), 'قبل 11 يومًا');
  });
}
