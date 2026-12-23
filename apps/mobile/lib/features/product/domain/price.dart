/// The one place the app prices a product line, with the server's `priceLine` (CAT-API-1, #293): unit = size +
/// cut extra + packaging extra + cook extra (KIT, per unit), line = unit × quantity, VAT included, exclusions free. Same result shape and error
/// codes; the errors come in the order of the fixture and the server's price-line.ts (each once, in the order
/// found: SIZE_UNAVAILABLE comes before an unknown cut, packaging or exclusion), proven by
/// test/features/product/pricing_cases_test.dart on the shared docs/frontend/fixtures/pricing-cases.json. The server stays authoritative in the cart (CRT-API-1 #61).
library;

import 'package:jazlah/features/product/domain/product.dart';

abstract final class PriceError {
  static const productUnavailable = 'PRODUCT_UNAVAILABLE';
  static const sizeUnavailable = 'SIZE_UNAVAILABLE';
  static const cutPackagingIncompatible = 'INCOMPATIBLE_CUTTING_PACKAGING';
  static const optionNotInProduct = 'OPTION_NOT_IN_PRODUCT';

  /// A product with cuts needs one chosen. Unlike the others it keeps the price of what is chosen,
  /// so the bar still shows a total and the add button explains the missing cut (118-9573).
  static const optionRequired = 'OPTION_REQUIRED';
}

enum PriceKind { size, cut, packaging, cook }

/// One priced part of the unit price.
class PriceComponent {
  const PriceComponent(this.kind, this.optionId, this.halalas);

  final PriceKind kind;
  final String optionId;
  final int halalas;
}

class PriceLine {
  const PriceLine({required this.unitPrice, required this.lineTotal, required this.breakdown, required this.errors});

  final int unitPrice;
  final int lineTotal;
  final List<PriceComponent> breakdown;

  /// [PriceError] codes. When not empty, the line cannot be bought; its prices are 0 unless the only
  /// error is [PriceError.optionRequired].
  final List<String> errors;

  bool get ok => errors.isEmpty;

  /// Only a choice is missing: the total shows and the add button can say what to choose.
  bool get onlyMissingChoice => errors.length == 1 && errors.first == PriceError.optionRequired;
}

PriceLine priceLine(ProductDetail p, ProductSelection s) {
  assert(s.quantity >= 1, 'quantity starts at 1');
  final errors = <String>{};
  T? find<T>(List<T> list, String? id, String Function(T) idOf) {
    if (id == null) return null;
    final hit = list.where((o) => idOf(o) == id).firstOrNull;
    if (hit == null) errors.add(PriceError.optionNotInProduct);
    return hit;
  }

  if (!p.available) errors.add(PriceError.productUnavailable);
  final size = find(p.sizes, s.sizeId, (o) => o.id);
  if (s.sizeId == null) errors.add(PriceError.optionNotInProduct);
  if (size != null && !size.available) errors.add(PriceError.sizeUnavailable);
  final cut = find(p.cuts, s.cutId, (o) => o.id);
  final packaging = find(p.packagings, s.packagingId, (o) => o.id);
  final cook = find(p.cookOptions, s.cookDishId, (o) => o.dishId);
  for (final id in s.exclusionIds) {
    find(p.exclusions, id, (o) => o.id);
  }
  if (!p.compatible(s.cutId, s.packagingId)) errors.add(PriceError.cutPackagingIncompatible);
  if (errors.isEmpty && p.cuts.isNotEmpty && s.cutId == null) errors.add(PriceError.optionRequired);
  if (errors.any((e) => e != PriceError.optionRequired)) {
    return PriceLine(unitPrice: 0, lineTotal: 0, breakdown: const [], errors: errors.toList());
  }

  final breakdown = [
    PriceComponent(PriceKind.size, size!.id, size.priceHalalas),
    if (cut != null) PriceComponent(PriceKind.cut, cut.id, cut.extraHalalas),
    if (packaging != null) PriceComponent(PriceKind.packaging, packaging.id, packaging.extraHalalas),
    if (cook != null) PriceComponent(PriceKind.cook, cook.dishId, cook.extraHalalas),
  ];
  final unit = breakdown.fold(0, (sum, c) => sum + c.halalas);
  return PriceLine(unitPrice: unit, lineTotal: unit * s.quantity, breakdown: breakdown, errors: errors.toList());
}
