import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «بالة» / «5 أكياس»: the unit noun for [count] (chips use 1).
String feedUnitLabel(AppLocalizations l10n, FeedUnit unit, [int count = 1]) => switch (unit) {
  FeedUnit.bale => l10n.feedUnitBale(count),
  FeedUnit.ton => l10n.feedUnitTon(count),
  FeedUnit.kg => l10n.feedUnitKg(count),
  FeedUnit.bag || FeedUnit.unknown => l10n.feedUnitBag(count),
};

/// «بالة 20 كجم» when a bale or bag carries a weight (D-2), else the unit noun.
String feedUnitWithWeight(AppLocalizations l10n, FeedUnit unit, int? weightKg) => unit.hasWeight && weightKg != null
    ? l10n.feedUnitWeight(feedUnitLabel(l10n, unit), weightKg)
    : feedUnitLabel(l10n, unit);

/// «للبالة» / "per bale".
String feedPerUnit(AppLocalizations l10n, FeedUnit unit) => switch (unit) {
  FeedUnit.bale => l10n.feedPerBale,
  FeedUnit.ton => l10n.feedPerTon,
  FeedUnit.kg => l10n.feedPerKg,
  FeedUnit.bag || FeedUnit.unknown => l10n.feedPerBag,
};

/// «38.00 ر.س / بالة 20 كجم»: the card price.
String feedPrice(AppLocalizations l10n, int halalas, FeedUnit unit, int? weightKg) =>
    l10n.feedPricePerUnit(formatHalalas(halalas), feedUnitWithWeight(l10n, unit, weightKg));

/// «1.90 ر.س للكجم», or null without a known weight.
String? feedPricePerKg(AppLocalizations l10n, int? perKgHalalas) =>
    perKgHalalas == null ? null : l10n.feedPriceFor(formatHalalas(perKgHalalas), l10n.feedPerKg);

/// «120 بالة».
String feedQuantity(AppLocalizations l10n, int quantity, FeedUnit unit) =>
    l10n.feedQuantityUnit('$quantity', feedUnitLabel(l10n, unit, quantity));

/// «مطلوب 5 طن برسيم» / "Wanted: 5 tons of alfalfa" (feed.md §3.5: the client builds it; EN lower-cases the type).
String feedRequestTitle(AppLocalizations l10n, FeedBuyRequest r) {
  final type = r.type.name.of(l10n.localeName);
  return l10n.feedRequestCardTitle(
    '${r.quantity}',
    feedUnitLabel(l10n, r.unit, r.quantity),
    l10n.localeName.startsWith('en') ? type.toLowerCase() : type,
  );
}

/// The requester's first name, or «عميل جزلة» (D-4).
String feedRequester(AppLocalizations l10n, FeedBuyRequest r) => r.requesterFirstName ?? l10n.feedCustomerFallback;

/// An API value (city, name) as a bidi isolate, so Arabic values keep an English line's order and vice versa (F-6).
String feedIsolate(String value) => '\u2068$value\u2069';

/// Business-type words a seller name starts with; the avatar letter comes from the word after them (F-5).
const _genericNameWords = {
  'مؤسسة', 'شركة', 'مصنع', 'مزرعة', 'مكتب', 'متجر', 'محل', 'مجموعة', //
  'est', 'est.', 'establishment', 'co', 'co.', 'company', 'corp', 'corp.', 'factory', 'farm', 'office', 'store', 'shop',
  'the',
};

/// One avatar letter: «مؤسسة وادي الخير للأعلاف» → «و», "Green Farm Co." → "G" (D-11: no seller photo).
/// Skips the generic words above and a leading «ال» / «لل»; Latin is uppercased.
String feedSellerInitial(String name) {
  final words = name.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).toList();
  if (words.isEmpty) return '';
  final word = words.firstWhere((w) => !_genericNameWords.contains(w.toLowerCase()), orElse: () => words.first);
  final bare = word.length > 2 && (word.startsWith('ال') || word.startsWith('لل')) ? word.substring(2) : word;
  return String.fromCharCode(bare.runes.first).toUpperCase();
}

/// Whole kilometres as in Figma; null without `near`, or under half a km (same place: the city says it).
int? feedWholeKm(double? km) => km == null || km.round() == 0 ? null : km.round();

/// «12 كم», or null (see [feedWholeKm]).
String? feedDistance(AppLocalizations l10n, double? km) => switch (feedWholeKm(km)) {
  final whole? => l10n.feedKm('$whole'),
  null => null,
};

String feedListingStatusLabel(AppLocalizations l10n, FeedListingStatus s) => switch (s) {
  FeedListingStatus.active => l10n.feedStatusActive,
  FeedListingStatus.paused => l10n.feedStatusPaused,
  FeedListingStatus.expired => l10n.feedStatusExpired,
  FeedListingStatus.removed => l10n.feedStatusRemoved,
  FeedListingStatus.deleted || FeedListingStatus.unknown => l10n.feedStatusDeleted,
};

String feedRejectionLabel(AppLocalizations l10n, FeedRejectionReason r) => switch (r) {
  FeedRejectionReason.incompleteInfo => l10n.feedRejectIncompleteInfo,
  FeedRejectionReason.invalidRegistration => l10n.feedRejectInvalidRegistration,
  FeedRejectionReason.notFeedBusiness => l10n.feedRejectNotFeedBusiness,
  FeedRejectionReason.other || FeedRejectionReason.unknown => l10n.feedReasonOther,
};

String feedRemovalLabel(AppLocalizations l10n, FeedRemovalReason r) => switch (r) {
  FeedRemovalReason.prohibitedItem => l10n.feedRemovedProhibitedItem,
  FeedRemovalReason.misleading => l10n.feedRemovedMisleading,
  FeedRemovalReason.offensiveContent => l10n.feedRemovedOffensive,
  FeedRemovalReason.fraud => l10n.feedRemovedFraud,
  FeedRemovalReason.duplicate => l10n.feedRemovedDuplicate,
  FeedRemovalReason.other || FeedRemovalReason.unknown => l10n.feedReasonOther,
};

/// The label, then the note when there is one (moderation.md §3.5).
String feedReasonText(String label, String? note) => note == null || note.isEmpty ? label : '$label: $note';
