import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/product/domain/product.dart';

/// A product's detail page data (GET /v1/public/products/{id}).
// ignore: one_member_abstracts, the seam between the API and the USE_MOCKS data.
abstract interface class ProductRepository {
  Future<ProductDetail> product(String id);
}

class ApiProductRepository implements ProductRepository {
  ApiProductRepository(this._api);

  final JazlaApi _api;

  /// The API names packagings by kind only.
  static const packagingNames = {
    'trays': LocalizedText('أطباق', 'Trays'),
    'bags': LocalizedText('كيس عادي', 'Regular bag'),
    'vacuum': LocalizedText('تغليف مفرغ', 'Vacuum packed'),
    'none': LocalizedText('بدون تغليف', 'No packaging'),
  };

  static LocalizedText _text(LocalizedTextResponseDto t) => LocalizedText(t.ar, t.en);

  /// The generated product DTO as the product page reads it (also the occasion animals, §5.1).
  static ProductDetail detailFrom(PublicProductResponseDto d) {
    final ar = d.description.ar ?? d.description.en;
    final en = d.description.en ?? d.description.ar;
    return ProductDetail(
      id: d.id,
      vendorId: d.vendor.id,
      vendorName: d.vendor.name == null ? null : _text(d.vendor.name!),
      name: _text(d.name),
      description: ar == null ? null : LocalizedText(ar, en!),
      fulfilment: switch (d.fulfilment) {
        PublicProductResponseDtoFulfilmentEnum.delivery => Fulfilment.delivery,
        PublicProductResponseDtoFulfilmentEnum.pickup => Fulfilment.pickup,
        PublicProductResponseDtoFulfilmentEnum.both => Fulfilment.both,
        PublicProductResponseDtoFulfilmentEnum.unknownDefaultOpenApi => null,
      },
      images: [for (final i in d.images) ?i.url],
      sizes: [
        for (final s in d.sizes)
          ProductSize(
            id: s.id,
            grams: s.approxWeightGrams.toInt(),
            priceHalalas: s.priceHalalas.toInt(),
            tag: s.tag == null ? null : _text(s.tag!),
            available: s.isAvailable,
          ),
      ],
      cuts: [
        for (final c in d.cuttings)
          ProductOption(id: c.cuttingStyleId, name: _text(c.name), extraHalalas: c.extraPriceHalalas.toInt()),
      ],
      packagings: [
        for (final p in d.packagings)
          if (packagingNames[p.packaging.value] case final name?)
            ProductOption(id: p.packaging.value, name: name, extraHalalas: p.extraPriceHalalas.toInt()),
      ],
      exclusions: [for (final e in d.exclusions) ProductOption(id: e.id, name: _text(e.name))],
      available: d.isAvailable,
      pointsToEarn: d.pointsToEarn,
      defaultSizeId: d.defaultSizeId,
      incompatible: incompatibleFrom([for (final i in d.incompatiblePairs) (i.cuttingStyleId, i.packaging.value)]),
      cookOptions: [
        for (final c in d.cookOptions ?? const <PublicCookOptionResponseDto>[])
          CookOption(
            dishId: c.dishId,
            name: _text(c.name),
            servesPeople: c.servesPeople.toInt(),
            extraHalalas: c.extraPriceHalalas.toInt(),
          ),
      ],
      cookAvailability: d.cookAvailability == null
          ? null
          : CookAvailability(
              // The client parses `yyyy-MM-dd` as local midnight: its first 10 characters are the same day.
              earliestDate: d.cookAvailability!.earliestDate.toIso8601String().substring(0, 10),
              sameDayCutoff: d.cookAvailability!.sameDayCutoff,
            ),
      dish: d.dish == null ? null : Dish(id: d.dish!.id, name: _text(d.dish!.name)),
      servesPeople: d.servesPeople,
      readyInMinutes: d.readyInMinutes,
      orderType: d.orderType == PublicProductResponseDtoOrderTypeEnum.unknownDefaultOpenApi ? null : d.orderType?.value,
      // shortcut: no store rating or freshness (slaughter time, chilled window) in the public detail yet, API gap
      // for CAT-API-5 #50 (not-built-yet.md); both are hidden.
    );
  }

  @override
  Future<ProductDetail> product(String id) async {
    try {
      return detailFrom((await _api.getPublicCatalogApi().publicGetProduct(id: id)).data!);
    } catch (e) {
      throw ApiError.from(e);
    }
  }
}
