import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/stories/data/stories_repository.dart';
import 'package:jazlah/features/stories/data/story_picker.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/stories/presentation/story_post_screens.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/order_fakes.dart';
import '../../helpers/pump_screen.dart';

const Set<Feature> _on = {Feature.vendorStories};

JazlaApi _api(FakeHttp http) => JazlaApi(dio: Dio(BaseOptions(baseUrl: 'https://api.test'))..httpClientAdapter = http);

Map<String, Object?> _storyJson(String id, {String status = 'pending', String? orderId = 'o1'}) => {
  'id': id,
  'mediaKind': 'photo',
  'mediaUrl': 'https://media.test/$id.jpg',
  'durationMs': null,
  'authorType': 'customer',
  'link': null,
  'publishedAt': null,
  'expiresAt': null,
  'viewCount': 0,
  'authorName': 'خالد',
  'caption': null,
  'vendor': null,
  'createdAt': '2026-12-19T09:00:00Z',
  'status': status,
  'isExpired': false,
  'orderId': orderId,
  'orderNumber': '10482',
  'rejectionReason': null,
  'reviewedAt': null,
};

/// The mock repository that can fail the next post with [failWith].
class _Repo extends MockStoriesRepository {
  String? failWith;
  final captions = <String?>[];

  @override
  Future<bool> post({required String orderId, required String path, String? caption}) async {
    captions.add(caption);
    if (failWith case final code?) throw ApiError(code: code);
    return super.post(orderId: orderId, path: path, caption: caption);
  }
}

void main() {
  group('the API', () {
    test('posting uploads the file as stories.media, then posts the story with its caption', () async {
      final dir = Directory.systemTemp.createTempSync('story');
      addTearDown(() => dir.deleteSync(recursive: true));
      final clip = File('${dir.path}/clip.MOV')..writeAsBytesSync([1, 2, 3]);
      final http = FakeHttp(
        (r) => switch (r.path) {
          _ when r.uri.host == 'storage.test' => const HttpAnswer(204, ''),
          '/v1/customer/media/uploads' => const HttpAnswer(201, {
            'mediaId': 'm1',
            'url': 'https://storage.test/jazlah-public',
            'fields': {'key': 'stories/m1'},
            'expiresAt': '2026-12-19T10:00:00Z',
            'confirmBy': '2026-12-19T11:00:00Z',
          }),
          '/v1/customer/media/m1/confirm' => {
            'id': 'm1',
            'purpose': 'stories.media',
            'visibility': 'public',
            'status': 'confirmed',
            'sizeBytes': 3,
            'contentType': 'video/quicktime',
            'originalFileName': 'clip.MOV',
            'confirmedAt': '2026-12-19T09:01:00Z',
          },
          '/v1/customer/stories' when r.method == 'POST' => HttpAnswer(201, _storyJson('s1')),
          '/v1/public/stories/s0/views' => const HttpAnswer(204, ''),
          '/v1/customer/stories' => {
            'items': [
              _storyJson('s1'),
              _storyJson('s0', status: 'approved', orderId: 'o0'),
              _storyJson('s9', orderId: null),
            ],
            'nextCursor': null,
          },
          _ => null,
        },
      );
      final repo = ApiStoriesRepository(_api(http));

      expect(
        await repo.post(orderId: 'o1', path: clip.path, caption: 'ذُبح اليوم'),
        isFalse,
        reason: 'pending review',
      );
      expect(jsonBody(http.to('/v1/customer/media/uploads').single), {
        'contentType': 'video/quicktime',
        'fileName': 'clip.MOV',
        'purpose': 'stories.media',
      });
      expect(http.requests.singleWhere((r) => r.uri.host == 'storage.test').headers['Authorization'], isNull);
      expect(http.to('/v1/customer/media/m1/confirm'), hasLength(1));
      expect(jsonBody(http.requests.singleWhere((r) => r.path == '/v1/customer/stories' && r.method == 'POST')), {
        'orderId': 'o1',
        'mediaId': 'm1',
        'caption': 'ذُبح اليوم',
      });
      expect(await repo.postedOrderIds(), {'o1', 'o0'});
      await repo.view('s0');
      expect(http.to('/v1/public/stories/s0/views').single.method, 'POST');
    });

    test('a refused story is an ApiError with its code', () async {
      final dir = Directory.systemTemp.createTempSync('story');
      addTearDown(() => dir.deleteSync(recursive: true));
      final photo = File('${dir.path}/a.jpg')..writeAsBytesSync([1]);
      final http = FakeHttp(
        (r) => switch (r.path) {
          _ when r.uri.host == 'storage.test' => const HttpAnswer(204, ''),
          '/v1/customer/media/uploads' => const HttpAnswer(201, {
            'mediaId': 'm1',
            'url': 'https://storage.test/b',
            'fields': <String, String>{},
            'expiresAt': '2026-12-19T10:00:00Z',
            'confirmBy': '2026-12-19T11:00:00Z',
          }),
          '/v1/customer/media/m1/confirm' => {
            'id': 'm1',
            'purpose': 'stories.media',
            'visibility': 'public',
            'status': 'confirmed',
            'sizeBytes': 1,
            'contentType': 'image/jpeg',
            'originalFileName': 'a.jpg',
            'confirmedAt': '2026-12-19T09:01:00Z',
          },
          '/v1/customer/stories' => apiError(409, 'STORY_ALREADY_EXISTS'),
          _ => null,
        },
      );
      final repo = ApiStoriesRepository(_api(http));
      await expectLater(
        repo.post(orderId: 'o1', path: photo.path),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', 'STORY_ALREADY_EXISTS')),
      );
      await expectLater(repo.post(orderId: 'o1', path: photo.path), throwsA(isA<ApiError>()));
      expect(http.to('/v1/customer/media/uploads'), hasLength(1), reason: 'a retry does not upload again');
    });
  });

  group('refusing a file', () {
    PickedStory p(String path, {bool video = false, int seconds = 0, int bytes = 1000}) =>
        (path: path, isVideo: video, length: Duration(seconds: seconds), bytes: bytes);

    test('a photo, an MP4 of 30 s and a MOV pass', () {
      expect(refuseStory(p('a.jpg')), isNull);
      expect(refuseStory(p('a.mp4', video: true, seconds: 30)), isNull);
      expect(refuseStory(p('a.MOV', video: true, seconds: 12)), isNull);
    });

    test('over 30 s, another video type, or over 30 MiB is refused', () {
      expect(refuseStory(p('a.mp4', video: true, seconds: 31)), StoryRefusal.videoTooLong);
      expect(refuseStory(p('a.webm', video: true)), StoryRefusal.videoType);
      expect(refuseStory(p('a.jpg', bytes: maxStoryBytes + 1)), StoryRefusal.tooBig);
    });
  });

  group('the order', () {
    testWidgets('no «شارك قصتك» while the flag is off (build 4)', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        overrides: [storiesRepositoryProvider.overrideWithValue(_Repo())],
      );
      expect(find.text('شارك قصتك'), findsNothing);
    });

    testWidgets('a received order offers it once; an order on its way does not', (t) async {
      final repo = _Repo();
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        flags: _on,
        overrides: [storiesRepositoryProvider.overrideWithValue(repo)],
      );
      await t.tap(find.text('شارك قصتك'));
      await t.pumpAndSettle();
      expect(find.text('route:/orders/o-1/story'), findsOneWidget);
    });

    testWidgets('hidden once the order has a story', (t) async {
      final repo = _Repo()..posted.add('o-1');
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        flags: _on,
        overrides: [storiesRepositoryProvider.overrideWithValue(repo)],
      );
      expect(find.text('شارك قصتك'), findsNothing);
    });

    testWidgets('not before delivery', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.outForDelivery,
        flags: _on,
        overrides: [storiesRepositoryProvider.overrideWithValue(_Repo())],
      );
      expect(find.text('شارك قصتك'), findsNothing);
    });
  });

  group('capture', () {
    late _Repo repo;
    late PickedStory next;

    Future<void> pump(WidgetTester t) async {
      repo = _Repo();
      await pumpOrderScreen(
        t,
        const StoryCaptureScreen(orderId: 'o-1'),
        status: OrderStatus.delivered,
        flags: _on,
        overrides: [
          storiesRepositoryProvider.overrideWithValue(repo),
          storyPickerProvider.overrideWithValue((_) async => next),
        ],
      );
    }

    testWidgets('the order on top; a photo, a chip, then publish goes to the done screen', (t) async {
      next = (path: '/nowhere/a.jpg', isVideo: false, length: null, bytes: 1000);
      await pump(t);
      expect(find.textContaining('طلب #'), findsOneWidget);
      expect(find.text('صوّر طبقك أو طلبك كما وصلك'), findsOneWidget);
      expect(find.text('انشر قصتك'), findsNothing, reason: 'nothing picked yet');
      await t.tap(find.bySemanticsLabel('التقط صورة'));
      await t.pump();
      await t.tap(find.text('ذُبح اليوم'));
      await t.pump();
      await t.tap(find.text('انشر قصتك'));
      await t.pumpAndSettle();
      expect(repo.captions, ['ذُبح اليوم']);
      expect(repo.posted, {'o-1'});
      expect(find.text('route:/stories/posted'), findsOneWidget);
    });

    testWidgets('a gallery video over 30 s is refused and nothing can be posted', (t) async {
      next = (path: '/nowhere/long.mp4', isVideo: true, length: const Duration(seconds: 45), bytes: 1000);
      await pump(t);
      await t.tap(find.bySemanticsLabel('اختر من المعرض'));
      await t.pump();
      expect(find.text('الفيديو أطول من 30 ثانية. اختر مقطعًا أقصر.'), findsOneWidget);
      expect(find.text('انشر قصتك'), findsNothing);
    });

    testWidgets('STORY_ALREADY_EXISTS says so and stays', (t) async {
      next = (path: '/nowhere/a.jpg', isVideo: false, length: null, bytes: 1000);
      await pump(t);
      repo.failWith = 'STORY_ALREADY_EXISTS';
      await t.tap(find.bySemanticsLabel('التقط صورة'));
      await t.pump();
      await t.tap(find.text('انشر قصتك'));
      await t.pump();
      expect(find.text('شاركت قصة هذا الطلب من قبل.'), findsOneWidget);
      expect(find.text('انشر قصتك'), findsOneWidget);
    });
  });

  group('done', () {
    Future<void> pump(WidgetTester t, {required bool published, required int points}) => t.pumpScreen(
      StoryPostedScreen(posted: (path: '/nowhere/a.jpg', isVideo: false, published: published, points: points)),
    );

    testWidgets('waiting for review: sent, and the points come once it is live', (t) async {
      await pump(t, published: false, points: 50);
      expect(find.text('أُرسلت قصتك!'), findsOneWidget);
      expect(find.text('تظهر في قصص جزلة لكل العملاء بعد مراجعتها'), findsOneWidget);
      expect(find.text('+50 نقطة عند النشر'), findsOneWidget);
      await t.tap(find.text('شاهد القصص'));
      await t.pumpAndSettle();
      expect(find.text('route:/stories'), findsOneWidget);
    });

    testWidgets('live at once: posted with its points; no points without loyalty', (t) async {
      await pump(t, published: true, points: 50);
      expect(find.text('نُشرت قصتك!'), findsOneWidget);
      expect(find.text('+50 نقطة'), findsOneWidget);
      await pump(t, published: true, points: 0);
      expect(find.textContaining('نقطة'), findsNothing);
    });
  });
}
