import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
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

  static ProductDetail _detail(PublicProductResponseDto d) {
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
      // shortcut: orderType (the Adha day card) maps once the client is regenerated from #126; null until then.
      // shortcut: cookDishId/cookOptions map once the client is regenerated from #126.
      // shortcut: no store rating or freshness (slaughter time, chilled window) in the public detail yet, API gap
      // for CAT-API-5 #50 (not-built-yet.md); both are hidden.
    );
  }

  @override
  Future<ProductDetail> product(String id) async {
    try {
      return _detail((await _api.getPublicCatalogApi().publicGetProduct(id: id)).data!);
    } catch (e) {
      throw ApiError.from(e);
    }
  }
}
