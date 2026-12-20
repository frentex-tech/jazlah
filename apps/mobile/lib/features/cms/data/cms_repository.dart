import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cms/domain/cms.dart';

/// Managed content (CMS-API-1 #162). Every call is FEATURE_DISABLED while `content` is off.
abstract interface class CmsRepository {
  Future<List<CmsBanner>> banners();

  /// Signed in: the ones due for the customer (the API applies the frequency); a guest: every live one.
  Future<List<CmsPopup>> popups({required bool signedIn});

  /// Customers only.
  Future<void> seen(String popupId);

  /// NOT_FOUND until the admin writes it.
  Future<CmsPage> page(PageSlug slug);
}

class ApiCmsRepository implements CmsRepository {
  ApiCmsRepository(JazlaApi api) : _public = api.getPublicContentApi(), _customer = api.getCustomerContentApi();

  final PublicContentApi _public;
  final CustomerContentApi _customer;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  /// Null for a kind this app version doesn't know: the banner or button then opens nothing.
  static CmsLink? _link(CmsLinkResponseDto? d) {
    if (d == null) return null;
    final kind = CmsLinkKind.values.asNameMap()[d.kind.value];
    return kind == null ? null : (kind: kind, id: d.id, url: d.url);
  }

  @override
  Future<List<CmsBanner>> banners() => _call(() async {
    final items = (await _public.publicListCmsBanners()).data!.items;
    return [
      for (final b in items) (id: b.id, imageArUrl: b.imageArUrl, imageEnUrl: b.imageEnUrl, link: _link(b.link)),
    ];
  });

  @override
  Future<List<CmsPopup>> popups({required bool signedIn}) => _call(() async {
    final items = (await (signedIn ? _customer.customerListCmsPopups() : _public.publicListCmsPopups())).data!.items;
    return [
      for (final p in items)
        CmsPopup(
          id: p.id,
          title: LocalizedText(p.titleAr, p.titleEn),
          body: LocalizedText(p.bodyAr, p.bodyEn),
          // An unknown frequency is shown once, the safest.
          frequency: switch (p.frequency) {
            PublicPopupResponseDtoFrequencyEnum.daily => PopupFrequency.daily,
            PublicPopupResponseDtoFrequencyEnum.everyOpen => PopupFrequency.everyOpen,
            _ => PopupFrequency.once,
          },
          imageUrl: p.imageUrl,
          link: _link(p.link),
        ),
    ];
  });

  @override
  Future<void> seen(String popupId) => _call(() => _customer.customerMarkCmsPopupSeen(id: popupId));

  @override
  Future<CmsPage> page(PageSlug slug) => _call(() async {
    final d = (await _public.publicGetCmsPage(slug: slug.name)).data!;
    return (content: LocalizedText(d.contentAr, d.contentEn), version: d.version);
  });
}

/// USE_MOCKS and tests: two banners, one `once` pop-up, the FAQ and about pages (terms and privacy not written yet).
class MockCmsRepository implements CmsRepository {
  MockCmsRepository({this.delay = const Duration(milliseconds: 300)});

  final Duration delay;
  final List<String> seenIds = [];

  Future<void> _wait() => delay > Duration.zero ? Future<void>.delayed(delay) : Future.value();

  @override
  Future<List<CmsBanner>> banners() async {
    await _wait();
    return const [
      (
        id: 'b1',
        imageArUrl: 'assets/images/steaks-dark.jpg',
        imageEnUrl: 'assets/images/steaks-dark.jpg',
        link: (kind: CmsLinkKind.category, id: 'c-sheep', url: null),
      ),
      (id: 'b2', imageArUrl: 'assets/images/butchers.jpg', imageEnUrl: 'assets/images/butchers.jpg', link: null),
    ];
  }

  @override
  Future<List<CmsPopup>> popups({required bool signedIn}) async {
    await _wait();
    if (signedIn && seenIds.contains('p1')) return const [];
    return const [
      CmsPopup(
        id: 'p1',
        title: LocalizedText('توصيل مجاني لأول طلب', 'Free delivery on your first order'),
        body: LocalizedText(
          'اطلب اليوم ووصلك لباب البيت بدون رسوم توصيل.',
          'Order today, delivered free to your door.',
        ),
        frequency: PopupFrequency.once,
        link: (kind: CmsLinkKind.category, id: 'c-sheep', url: null),
      ),
    ];
  }

  @override
  Future<void> seen(String popupId) async {
    await _wait();
    seenIds.add(popupId);
  }

  @override
  Future<CmsPage> page(PageSlug slug) async {
    await _wait();
    return switch (slug) {
      PageSlug.faq => (
        content: const LocalizedText(
          '## كيف أطلب؟\nاختر المتجر والمنتج، ثم **أضفه للسلة** وأكمل الطلب.\n\n## متى يصل طلبي؟\n- التوصيل في الموعد الذي تختاره\n- الاستلام من المتجر متاح لبعض المتاجر',
          '## How do I order?\nPick a store and a product, then **add it to the cart** and check out.\n\n## When does my order arrive?\n- Delivery at the time you choose\n- Pickup from the store where offered',
        ),
        version: 3,
      ),
      PageSlug.about => (
        content: const LocalizedText(
          '# جزلة\nمنصة اللحوم الطازجة من أفضل الملاحم في المملكة.',
          '# Jazlah\nFresh meat from the best butchers in the Kingdom.',
        ),
        version: 1,
      ),
      _ => throw const ApiError(code: 'NOT_FOUND'),
    };
  }
}
