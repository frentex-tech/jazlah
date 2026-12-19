import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/media/media_upload.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/stories/domain/story.dart';

/// Pickup stories customers shared after delivery, newest first (approved ones only), and posting one.
abstract interface class StoriesRepository {
  Future<CatalogPage<Story>> list({String? cursor, int limit = 20});

  /// The bar's stories (`vendorStories`): one run per author, Jazlah's first, each author's oldest first; every
  /// [Story.group] set.
  Future<List<Story>> groups();

  /// Counts one open of a live story.
  Future<void> view(String id);

  /// Uploads [path] (a photo or an MP4/MOV) as `stories.media` and posts the story of [orderId]. True when it is
  /// public at once; false while it waits for review. STORY_ALREADY_EXISTS, STORY_ORDER_NOT_DELIVERED and the
  /// media errors are [ApiError]s. A retry after a failure does not upload the file again.
  Future<bool> post({required String orderId, required String path, String? caption});

  /// The orders the customer already posted a story for (`GET /v1/customer/stories`).
  Future<Set<String>> postedOrderIds();
}

/// `GET /v1/public/stories` (PublicStoryPageResponseDto) and the customer's `/v1/customer/stories`.
class ApiStoriesRepository implements StoriesRepository {
  ApiStoriesRepository(this._api)
    : _media = MediaUploader(_api, RequestCustomerUploadDtoPurposeEnum.storiesPeriodMedia);

  final JazlaApi _api;
  final MediaUploader _media;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<CatalogPage<Story>> list({String? cursor, int limit = 20}) => _call(() async {
    final page = (await _api.getPublicStoriesApi().publicListStories(cursor: cursor, limit: limit)).data!;
    return CatalogPage([for (final s in page.items) storyFrom(s)], page.nextCursor);
  });

  @override
  Future<List<Story>> groups() => _call(() async {
    final page = (await _api.getPublicStoriesApi().publicListStoryGroups()).data!;
    return [
      for (final g in page.items)
        for (final s in g.stories)
          if (s.mediaUrl != null) storyFrom(s, group: g.key),
    ];
  });

  @override
  Future<void> view(String id) => _call(() => _api.getPublicStoriesApi().publicRecordStoryView(id: id));

  @override
  Future<bool> post({required String orderId, required String path, String? caption}) => _call(() async {
    final mediaId = await _media.upload(path);
    final story = (await _api.getCustomerStoriesApi().customerCreateStory(
      createStoryDto: CreateStoryDto(orderId: orderId, mediaId: mediaId, caption: caption),
    )).data!;
    return story.status == StoryResponseDtoStatusEnum.approved;
  });

  // shortcut: the newest 50 only (one per received order); page when a customer has more stories than that.
  @override
  Future<Set<String>> postedOrderIds() => _call(() async {
    final page = (await _api.getCustomerStoriesApi().customerListStories(limit: 50)).data!;
    return {for (final s in page.items) ?s.orderId};
  });

  static Story storyFrom(PublicStoryResponseDto s, {String? group}) => Story(
    id: s.id,
    isVideo: s.mediaKind == PublicStoryResponseDtoMediaKindEnum.video,
    mediaUrl: s.mediaUrl,
    authorName: s.authorName,
    caption: s.caption,
    vendorId: s.vendor?.id,
    vendorName: s.vendor == null ? null : LocalizedText(s.vendor!.name.ar, s.vendor!.name.en),
    vendorLogoUrl: s.vendor?.logoUrl,
    createdAt: s.createdAt,
    group: group,
    // Build 4's flat list keeps its store card: a link is followed only in the bar's groups.
    link: switch (s.link) {
      final l? when group != null && l.kind == StoryLinkKind.product => (product: true, id: l.id),
      final l? when group != null && l.kind == StoryLinkKind.store => (product: false, id: l.id),
      _ => null,
    },
  );
}

/// USE_MOCKS: a few stories on the bundled photos; a posted story waits for review.
class MockStoriesRepository implements StoriesRepository {
  final Set<String> posted = {};

  @override
  Future<bool> post({required String orderId, required String path, String? caption}) async {
    await Future<void>.delayed(const Duration(milliseconds: 300));
    if (!posted.add(orderId)) throw const ApiError(code: 'STORY_ALREADY_EXISTS');
    return false;
  }

  @override
  Future<Set<String>> postedOrderIds() async => {...posted};

  final viewed = <String>[];

  @override
  Future<void> view(String id) async => viewed.add(id);

  /// Jazlah's story, a store's two offers, then each customer's story.
  @override
  Future<List<Story>> groups() async {
    final customers = (await list()).items;
    final now = DateTime.now();
    const store = LocalizedText('ملحمة النخبة', 'Al Nokhba Butchery');
    Story offer(String id, String caption, String photo, int hoursAgo, StoryLink link) => Story(
      id: id,
      mediaUrl: 'assets/images/$photo',
      authorName: store.ar,
      caption: caption,
      vendorId: 'v-nukhba',
      vendorName: store,
      createdAt: now.subtract(Duration(hours: hoursAgo)),
      group: 'vendor:v-nukhba',
      link: link,
    );
    return [
      Story(
        id: 'p1',
        mediaUrl: 'assets/images/butchers.jpg',
        authorName: 'جزلة',
        caption: 'ذبائح اليوم وصلت',
        createdAt: now.subtract(const Duration(hours: 1)),
        group: 'platform',
      ),
      offer('v1', 'خصم ١٥٪ على الريب آي', 'steaks-dark.jpg', 6, (product: true, id: 'p-ribeye')),
      offer('v2', 'تعرّف على ملحمتنا', 'cuts.jpg', 3, (product: false, id: 'v-nukhba')),
      for (final c in customers)
        Story(
          id: c.id,
          mediaUrl: c.mediaUrl,
          authorName: c.authorName,
          caption: c.caption,
          vendorId: c.vendorId,
          vendorName: c.vendorName,
          createdAt: c.createdAt,
          group: 'customer:${c.id}',
        ),
    ];
  }

  @override
  Future<CatalogPage<Story>> list({String? cursor, int limit = 20}) async {
    await Future<void>.delayed(const Duration(milliseconds: 300));
    final now = DateTime.now();
    Story story(String id, String author, String caption, String photo, int hoursAgo) => Story(
      id: id,
      mediaUrl: 'assets/images/$photo',
      authorName: author,
      caption: caption,
      vendorId: 'v-nukhba',
      vendorName: const LocalizedText('ملحمة النخبة', 'Al Nokhba Butchery'),
      createdAt: now.subtract(Duration(hours: hoursAgo)),
    );
    return CatalogPage([
      story('s1', 'أم فهد', 'مفطح العزيمة وصل طازج وفي وقته', 'lamb-raw.jpg', 2),
      story('s2', 'سعد', 'ريب آي للعشاء', 'steaks-dark.jpg', 5),
      story('s3', 'خالد', 'شوي الاستراحة', 'cuts.jpg', 26),
      story('s4', 'نورة', 'معتّق 21 يوم', 'ribeye-paper.jpg', 50),
    ], null);
  }
}
