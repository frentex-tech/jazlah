/// A product as its detail page shows it (public product, CAT-API-5). Money is integer halalas, VAT
/// included. Fields marked "API gap" have no source in openapi.json yet: only the mock fills them, the
/// API repository leaves the default and the page hides what they feed (docs/frontend/not-built-yet.md).
library;

import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';

/// How the product can be received.
enum Fulfilment { delivery, pickup, both }

class ProductSize {
  const ProductSize({
    required this.id,
    required this.grams,
    required this.priceHalalas,
    this.tag,
    this.available = true,
  });

  final String id;

  /// Approximate weight; the label ("500 g", "1 kg") is built from it.
  final int grams;
  final int priceHalalas;
  final LocalizedText? tag;

  /// API gap: stock per size.
  final bool available;
}

/// A cut, a packaging or an exclusion. Exclusions are free.
class ProductOption {
  const ProductOption({required this.id, required this.name, this.extraHalalas = 0});

  final String id;
  final LocalizedText name;
  final int extraHalalas;
}

class ProductDetail {
  const ProductDetail({
    required this.id,
    required this.vendorId,
    required this.name,
    required this.sizes,
    this.vendorName,
    this.description,
    this.images = const [],
    this.cuts = const [],
    this.packagings = const [],
    this.exclusions = const [],
    this.available = true,
    this.fulfilment,
    this.vendorRating,
    this.slaughteredAt,
    this.deliveredWithinHours,
    this.defaultSizeId,
    this.incompatible = const {},
    this.pointsToEarn,
    this.cookOptions = const [],
    this.cookAvailability,
    this.dish,
    this.servesPeople,
    this.readyInMinutes,
    this.orderType,
  });

  final String id;
  final String vendorId;
  final LocalizedText? vendorName;
  final LocalizedText name;
  final LocalizedText? description;
  final List<String> images;
  final List<ProductSize> sizes;
  final List<ProductOption> cuts;
  final List<ProductOption> packagings;
  final List<ProductOption> exclusions;

  /// API gap: the detail has no availability flag (the card has).
  final bool available;

  /// Delivery, pickup or both; null when the API sends a value the app does not know. Not drawn: the
  /// Output's fulfilment badge has no design yet (not-built-yet.md).
  final Fulfilment? fulfilment;

  /// API gap: the store's rating.
  final double? vendorRating;

  /// API gap: slaughter time today (minutes after midnight, Riyadh) and the chilled delivery window.
  final int? slaughteredAt;
  final int? deliveredWithinHours;

  /// API gap: the size picked when the page opens; else the first available one.
  final String? defaultSizeId;

  /// API gap: packaging id → the cut ids it does not go with.
  final Map<String, Set<String>> incompatible;

  /// The loyalty points the from-price earns (LOY-API-1), shown as the API sends it: the app never
  /// counts points itself. Null while `loyalty` is off.
  final int? pointsToEarn;

  /// «اطبخها لي» dishes (KIT, a Jazlah carcass only); empty while `kitchens` is off.
  final List<CookOption> cookOptions;

  /// Set on a cooked dish or a product with cook options; null otherwise.
  final CookAvailability? cookAvailability;

  /// The dish of a cooked product (`orderType = cooked`), with [servesPeople] for its size line.
  final Dish? dish;
  final int? servesPeople;

  /// Minutes from now until the earliest delivery of the cooked dish, as the API computes it.
  final int? readyInMinutes;

  /// `orderType` (#126): `ready_meat`, `cooked` or `adha`; null when the API does not send it yet.
  final String? orderType;

  bool compatible(String? cutId, String? packagingId) =>
      cutId == null || packagingId == null || !(incompatible[packagingId]?.contains(cutId) ?? false);
}

/// What the customer picked on the page. Immutable; the page swaps it on every change.
class ProductSelection {
  const ProductSelection({
    this.sizeId,
    this.cutId,
    this.packagingId,
    this.exclusionIds = const {},
    this.quantity = 1,
    this.cookDishId,
  });

  /// The default size if it can be bought, else the first one that can; nothing else is pre-picked.
  factory ProductSelection.initial(ProductDetail p) {
    final open = p.sizes.where((s) => s.available);
    final preferred = open.where((s) => s.id == p.defaultSizeId);
    return ProductSelection(sizeId: (preferred.isNotEmpty ? preferred : open).firstOrNull?.id);
  }

  final String? sizeId;
  final String? cutId;
  final String? packagingId;
  final Set<String> exclusionIds;
  final int quantity;

  /// The «اطبخها لي» dish; null is «بدون طبخ».
  final String? cookDishId;

  static const maxQuantity = 99;

  ProductSelection _copy({
    required String? sizeId,
    required String? cutId,
    required String? packagingId,
    Set<String>? exclusionIds,
    int? quantity,
    String? Function()? cookDishId,
  }) => ProductSelection(
    sizeId: sizeId,
    cutId: cutId,
    packagingId: packagingId,
    exclusionIds: exclusionIds ?? this.exclusionIds,
    quantity: quantity ?? this.quantity,
    cookDishId: cookDishId == null ? this.cookDishId : cookDishId(),
  );

  ProductSelection withSize(String id) => _copy(sizeId: id, cutId: cutId, packagingId: packagingId);

  /// Choosing a cut drops a packaging that does not go with it (the customer picks one again).
  ProductSelection withCut(ProductDetail p, String id) =>
      _copy(sizeId: sizeId, cutId: id, packagingId: p.compatible(id, packagingId) ? packagingId : null);

  /// An incompatible packaging cannot be chosen: the selection stays as it was.
  ProductSelection withPackaging(ProductDetail p, String id) =>
      p.compatible(cutId, id) ? _copy(sizeId: sizeId, cutId: cutId, packagingId: id) : this;

  ProductSelection toggleExclusion(String id) => _copy(
    sizeId: sizeId,
    cutId: cutId,
    packagingId: packagingId,
    exclusionIds: exclusionIds.contains(id) ? ({...exclusionIds}..remove(id)) : {...exclusionIds, id},
  );

  /// A dish id, or null for «بدون طبخ».
  ProductSelection withCook(String? dishId) =>
      _copy(sizeId: sizeId, cutId: cutId, packagingId: packagingId, cookDishId: () => dishId);

  ProductSelection withQuantity(int q) =>
      _copy(sizeId: sizeId, cutId: cutId, packagingId: packagingId, quantity: q.clamp(1, maxQuantity));
}

/// The public product's `incompatiblePairs` (cutting style, packaging) as [ProductDetail.incompatible]:
/// packaging id → the cut ids it does not go with.
Map<String, Set<String>> incompatibleFrom(Iterable<(String cutId, String packagingId)> pairs) {
  final map = <String, Set<String>>{};
  for (final (cut, packaging) in pairs) {
    (map[packaging] ??= {}).add(cut);
  }
  return map;
}
