import 'package:jazlah/features/catalog/domain/catalog.dart';

// Managed content (CMS-API-1 #162, docs/frontend/cms.md), behind the `content` flag.

enum CmsLinkKind { product, category, store, url, occasions, visits, feed }

/// What a banner or a pop-up button opens: `id` for a product, category or store; `url` for a web page.
typedef CmsLink = ({CmsLinkKind kind, String? id, String? url});

/// A home banner showing now: one image per language.
typedef CmsBanner = ({String id, String imageArUrl, String imageEnUrl, CmsLink? link});

enum PopupFrequency { once, daily, everyOpen }

class CmsPopup {
  const CmsPopup({
    required this.id,
    required this.title,
    required this.body,
    required this.frequency,
    this.imageUrl,
    this.link,
  });

  final String id;
  final LocalizedText title;
  final LocalizedText body;
  final PopupFrequency frequency;

  /// Null: text only.
  final String? imageUrl;

  /// Null: the button only closes.
  final CmsLink? link;
}

enum PageSlug { terms, privacy, faq, about }

/// A static page: markdown per language.
typedef CmsPage = ({LocalizedText content, int version});

/// Whether a guest's pop-up is due, given when it was last shown on this device (the API decides for a customer):
/// `once` never again, `daily` not again the same Riyadh day, `every_open` always.
bool popupDue(PopupFrequency f, DateTime? lastShown, DateTime now) => switch (f) {
  PopupFrequency.once => lastShown == null,
  PopupFrequency.daily => lastShown == null || _riyadhDay(lastShown) != _riyadhDay(now),
  PopupFrequency.everyOpen => true,
};

/// The Riyadh calendar day (UTC+3, no daylight saving).
DateTime _riyadhDay(DateTime t) {
  final r = t.toUtc().add(const Duration(hours: 3));
  return DateTime.utc(r.year, r.month, r.day);
}
