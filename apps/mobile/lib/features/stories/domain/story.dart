import 'package:jazlah/features/catalog/domain/catalog.dart';

/// Where a story leads: a product, or a store (`product` false).
typedef StoryLink = ({bool product, String id});

/// A pickup story: a customer's photo (or MP4) of a delivered order, with the store it came from.
class Story {
  const Story({
    required this.id,
    required this.authorName,
    required this.createdAt,
    this.isVideo = false,
    this.mediaUrl,
    this.caption,
    this.vendorId,
    this.vendorName,
    this.vendorLogoUrl,
    this.group,
    this.link,
  });

  final String id;
  final bool isVideo;

  /// An https URL from the API or a bundled asset path from the mock; null while the media is processing.
  final String? mediaUrl;
  final String authorName;
  final String? caption;
  final String? vendorId;
  final LocalizedText? vendorName;
  final String? vendorLogoUrl;
  final DateTime createdAt;

  /// The author's key in the stories bar (`vendorStories`: one circle per author); null in build 4's flat list.
  final String? group;
  final StoryLink? link;

  /// The author's initials for the avatar disc («أم فهد» → «أف»).
  String get initials {
    final words = authorName.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).toList();
    if (words.isEmpty) return '';
    return words.length == 1 ? words.first[0] : '${words.first[0]}${words.last[0]}';
  }
}
