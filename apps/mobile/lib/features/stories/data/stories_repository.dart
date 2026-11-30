import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/stories/domain/story.dart';

/// Pickup stories customers shared after delivery, newest first (approved ones only).
// ignore: one_member_abstracts, the seam between the API and the USE_MOCKS data.
abstract interface class StoriesRepository {
  Future<CatalogPage<Story>> list({String? cursor, int limit = 20});
}

/// `GET /v1/public/stories` (PublicStoryPageResponseDto).
class ApiStoriesRepository implements StoriesRepository {
  ApiStoriesRepository(this._api);

  final JazlaApi _api;

  @override
  Future<CatalogPage<Story>> list({String? cursor, int limit = 20}) async {
    try {
      final page = (await _api.getPublicStoriesApi().publicListStories(cursor: cursor, limit: limit)).data!;
      return CatalogPage([for (final s in page.items) storyFrom(s)], page.nextCursor);
    } catch (e) {
      throw ApiError.from(e);
    }
  }

  static Story storyFrom(PublicStoryResponseDto s) => Story(
    id: s.id,
    isVideo: s.mediaKind == PublicStoryResponseDtoMediaKindEnum.video,
    mediaUrl: s.mediaUrl,
    authorName: s.authorName,
    caption: s.caption,
    vendorId: s.vendor?.id,
    vendorName: s.vendor == null ? null : LocalizedText(s.vendor!.name.ar, s.vendor!.name.en),
    vendorLogoUrl: s.vendor?.logoUrl,
    createdAt: s.createdAt,
  );
}

/// USE_MOCKS: a few stories on the bundled photos.
class MockStoriesRepository implements StoriesRepository {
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
