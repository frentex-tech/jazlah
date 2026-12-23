import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/product/data/product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';

/// Product details for USE_MOCKS and tests, for every product of [MockCatalogRepository] (same ids).
/// The ribeye of Al Falah (`p-falah-ribeye`) is the Figma product, option for option; the API-gap fields
/// (availability, per-size stock, rating, freshness, cut↔packaging rules) are filled.
class MockProductRepository implements ProductRepository {
  MockProductRepository({this.delay = const Duration(milliseconds: 400), this.sells});

  final Duration delay;

  /// Whether an `adha` or `cooked` product is shown now (its flag on, and for Adha the season open); NOT_FOUND
  /// otherwise, as the API (adha §1, kitchens §1). Null: always.
  final Future<bool> Function(String orderType)? sells;

  static const _img = 'assets/images';
  static const _photos = ['ribeye-paper', 'steaks-dark', 'cuts', 'lamb-raw', 'butchers'];

  static const _meatCuts = [
    ProductOption(id: 'cut-whole', name: LocalizedText('قطعة كاملة', 'Whole piece')),
    ProductOption(id: 'cut-slices', name: LocalizedText('شرائح', 'Slices')),
    ProductOption(id: 'cut-cubes', name: LocalizedText('مكعبات', 'Cubes'), extraHalalas: 200),
    ProductOption(id: 'cut-mince', name: LocalizedText('مفروم', 'Minced'), extraHalalas: 200),
  ];
  static const _poultryCuts = [
    ProductOption(id: 'cut-whole', name: LocalizedText('كامل', 'Whole')),
    ProductOption(id: 'cut-quarters', name: LocalizedText('أرباع', 'Quarters')),
    ProductOption(id: 'cut-boneless', name: LocalizedText('مكعبات بدون عظم', 'Boneless cubes'), extraHalalas: 300),
  ];
  static const _carcassCuts = [
    ProductOption(id: 'cut-whole', name: LocalizedText('كاملة', 'Whole')),
    ProductOption(id: 'cut-fridge', name: LocalizedText('تقطيع ثلاجة', 'Fridge cut')),
    ProductOption(id: 'cut-hadrami', name: LocalizedText('تقطيع حضرمي', 'Hadrami cut'), extraHalalas: 2000),
    ProductOption(id: 'cut-joints', name: LocalizedText('مفصّل', 'Jointed'), extraHalalas: 3000),
  ];

  /// The Adha cutting options (Figma «طريقة التقطيع»); «أرباع» and «مفروم» carry the contract's cut ids.
  static const adhaWhole = 'cut-adha-whole';
  static const adhaQuarters = '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21';
  static const adhaCooking = 'cut-adha-cooking';
  static const adhaMinced = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
  static const _adhaCuts = [
    ProductOption(id: adhaWhole, name: LocalizedText('كاملة بدون تقطيع', 'Whole, uncut')),
    ProductOption(id: adhaQuarters, name: LocalizedText('أرباع', 'Quarters')),
    ProductOption(id: adhaCooking, name: LocalizedText('قطع للطبخ', 'Cooking pieces')),
    ProductOption(id: adhaMinced, name: LocalizedText('مفروم ومقطّع صغير', 'Minced and small pieces')),
  ];

  static const _bag = ProductOption(id: 'bags', name: LocalizedText('كيس عادي', 'Regular bag'));
  static const _vacuum = ProductOption(
    id: 'vacuum',
    name: LocalizedText('تغليف مفرغ', 'Vacuum packed'),
    extraHalalas: 500,
  );
  static const _gift = ProductOption(id: 'gift-box', name: LocalizedText('صندوق هدية', 'Gift box'), extraHalalas: 1500);
  static const _trays = ProductOption(id: 'trays', name: LocalizedText('أطباق', 'Trays'), extraHalalas: 1000);

  /// A gift box does not take slices or mince (Figma: "change the cut to whole or cubes").
  static const _meatRules = {
    'gift-box': {'cut-slices', 'cut-mince'},
  };

  static const _meatExclusions = [
    ProductOption(id: 'ex-fat', name: LocalizedText('بدون دهن', 'No fat')),
    ProductOption(id: 'ex-bone', name: LocalizedText('بدون عظم', 'No bone')),
    ProductOption(id: 'ex-sinew', name: LocalizedText('بدون عصب', 'No sinew')),
  ];
  static const _carcassExclusions = [
    ProductOption(id: 'ex-head', name: LocalizedText('بدون رأس', 'No head')),
    ProductOption(id: 'ex-tripe', name: LocalizedText('بدون كرشة', 'No tripe')),
    ProductOption(id: 'ex-trotters', name: LocalizedText('بدون مقادم', 'No trotters')),
  ];

  static const _descriptions = {
    'c-cattle': LocalizedText('بقري محلي · الوزن يُحدَّد بعد التقطيع', 'Local beef · weight set after cutting'),
    'c-sheep': LocalizedText('غنم محلي · الوزن يُحدَّد بعد التقطيع', 'Local lamb · weight set after cutting'),
    'c-camel': LocalizedText('إبل محلية · الوزن يُحدَّد بعد التقطيع', 'Local camel · weight set after cutting'),
    'c-poultry': LocalizedText('دواجن بلدية · تُذبح يوميًا', 'Local poultry · slaughtered daily'),
    'c-grills': LocalizedText('متبّل وجاهز للشوي', 'Marinated, ready to grill'),
    'c-feed': LocalizedText('علف طبيعي من مزارعنا', 'Natural feed from our farms'),
  };

  /// «اطبخها لي» on one carcass (the contract's §5.5 values); the mock has no Jazlah store, so Al Falah's.
  static const cookedCarcass = 'p-falah-naimi-whole';
  static const _cookOptions = [
    CookOption(dishId: 'dish-kabsa', name: LocalizedText('كبسة', 'Kabsa'), extraHalalas: 6000, servesPeople: 6),
    CookOption(dishId: 'dish-mandi', name: LocalizedText('مندي', 'Mandi'), extraHalalas: 6000, servesPeople: 6),
    CookOption(dishId: 'dish-madhbi', name: LocalizedText('مظبي', 'Madhbi'), extraHalalas: 7500, servesPeople: 6),
  ];

  /// Tomorrow in Riyadh (UTC+3, no DST), `yyyy-MM-dd`.
  static String _tomorrow() =>
      DateTime.now().toUtc().add(const Duration(days: 1, hours: 3)).toIso8601String().substring(0, 10);

  static const _carcasses = {'naimi-whole', 'harri-half', 'tais-whole'};

  /// A whole or half carcass (order type carcass for the scheduling mock); every other mock product is ready meat.
  static bool isCarcass(String productId) => _carcasses.contains(productId.split('-').skip(2).join('-'));

  /// [available] overrides the card's (an Adha offer outside its season).
  static ProductDetail detail(ProductCard card, {bool? available}) {
    final slug = card.id.split('-').skip(2).join('-');
    final p = card.minPriceHalalas ?? 0;
    final List<ProductSize> sizes;
    var cuts = const <ProductOption>[];
    var packagings = const <ProductOption>[];
    var exclusions = const <ProductOption>[];
    var rules = const <String, Set<String>>{};
    String? defaultSize;

    if (MockCatalogRepository.isAdha(card.id)) {
      // An Adha carcass (ADH #133): at least one cut; the hashi is cut in quarters only (Figma).
      final hashi = slug == 'adha-hashi';
      sizes = hashi
          ? [ProductSize(id: 'sz-adha', grams: 150000, priceHalalas: p)]
          : [
              ProductSize(id: 'sz-adha-medium', grams: slug == 'adha-goat' ? 30000 : 45000, priceHalalas: p),
              ProductSize(id: 'sz-adha-large', grams: slug == 'adha-goat' ? 40000 : 55000, priceHalalas: p + 40000),
            ];
      cuts = hashi ? [_adhaCuts[1]] : _adhaCuts;
    } else if (card.dish != null) {
      // A cooked dish (KIT #129) comes as one tray, cooked as it is: no cut or packaging to choose.
      sizes = [ProductSize(id: 'sz-dish', grams: 1000, priceHalalas: p)];
    } else if (card.categoryId == 'c-feed') {
      sizes = [ProductSize(id: 'sz-unit', grams: slug == 'barley' ? 40000 : 20000, priceHalalas: p)];
    } else if (_carcasses.contains(slug)) {
      final whole = slug != 'harri-half';
      sizes = [
        ProductSize(id: 'sz-small', grams: whole ? 14000 : 7000, priceHalalas: p),
        ProductSize(
          id: 'sz-large',
          grams: whole ? 16000 : 8000,
          priceHalalas: p + (whole ? 15000 : 8000),
          tag: const LocalizedText('للولائم', 'For feasts'),
          // One sold-out size in the mock.
          available: whole,
        ),
      ];
      cuts = _carcassCuts;
      packagings = const [_bag, _trays];
      exclusions = _carcassExclusions;
    } else {
      sizes = [
        // The card price is the cheapest size (500 g); larger sizes cost a little less per kilo.
        ProductSize(id: 'sz-500g', grams: 500, priceHalalas: p),
        ProductSize(id: 'sz-1kg', grams: 1000, priceHalalas: 2 * (p - 500)),
        ProductSize(id: 'sz-2kg', grams: 2000, priceHalalas: 4 * (p - 500) - 600),
      ];
      defaultSize = 'sz-1kg';
      if (card.categoryId == 'c-grills') {
        // Marinated: no cut to choose.
        packagings = const [_bag, _vacuum];
      } else {
        final poultry = card.categoryId == 'c-poultry';
        cuts = poultry ? _poultryCuts : _meatCuts;
        packagings = poultry ? const [_bag, _vacuum] : const [_bag, _vacuum, _gift];
        rules = poultry ? const {} : _meatRules;
        exclusions = poultry
            ? const [ProductOption(id: 'ex-skin', name: LocalizedText('بدون جلد', 'No skin'))]
            : _meatExclusions;
      }
    }

    final cover = card.coverUrl;
    return ProductDetail(
      id: card.id,
      vendorId: card.vendorId,
      vendorName: card.vendorName,
      name: card.name,
      description: _descriptions[card.categoryId],
      images: cover == null
          ? const []
          : [
              cover,
              for (final ph in _photos)
                if ('$_img/$ph.jpg' != cover) '$_img/$ph.jpg',
            ].take(4).toList(),
      sizes: sizes,
      cuts: cuts,
      packagings: packagings,
      exclusions: exclusions,
      available: available ?? card.isAvailable,
      fulfilment: MockCatalogRepository.vendors.where((v) => v.id == card.vendorId).firstOrNull?.pickup ?? false
          ? Fulfilment.both
          : Fulfilment.delivery,
      vendorRating: MockCatalogRepository.vendors.where((v) => v.id == card.vendorId).firstOrNull?.rating,
      slaughteredAt: card.freshToday ? 6 * 60 + 30 : null,
      deliveredWithinHours: card.freshToday ? 3 : null,
      defaultSizeId: defaultSize,
      incompatible: rules,
      cookOptions: card.id == cookedCarcass ? _cookOptions : const [],
      cookAvailability: card.id == cookedCarcass || card.dish != null
          ? CookAvailability(earliestDate: _tomorrow(), sameDayCutoff: '18:00')
          : null,
      dish: card.dish,
      servesPeople: card.servesPeople,
      readyInMinutes: card.readyInMinutes,
      orderType: MockCatalogRepository.orderTypeOf(card),
    );
  }

  @override
  Future<ProductDetail> product(String id) async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    final card = MockCatalogRepository.productList.where((p) => p.id == id).firstOrNull;
    final type = card == null ? null : MockCatalogRepository.orderTypeOf(card);
    if (card == null || (type != null && sells != null && !await sells!(type))) {
      throw const ApiError(code: 'NOT_FOUND');
    }
    return detail(card);
  }
}
