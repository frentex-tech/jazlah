import 'package:jazlah/features/catalog/domain/catalog.dart';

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

  /// The author's initials for the avatar disc («أم فهد» → «أف»).
  String get initials {
    final words = authorName.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).toList();
    if (words.isEmpty) return '';
    return words.length == 1 ? words.first[0] : '${words.first[0]}${words.last[0]}';
  }
}
