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

/// shortcut: the generated client has no CMS routes until #624 (CMS-API-1) merges; until then the real wiring
/// answers like the flag being off (no banners, no pop-ups, the website pages). Replace with ApiCmsRepository then.
class UnavailableCmsRepository implements CmsRepository {
  const UnavailableCmsRepository();

  static const _off = ApiError(code: 'FEATURE_DISABLED');

  @override
  Future<List<CmsBanner>> banners() async => throw _off;

  @override
  Future<List<CmsPopup>> popups({required bool signedIn}) async => throw _off;

  @override
  Future<void> seen(String popupId) async => throw _off;

  @override
  Future<CmsPage> page(PageSlug slug) async => throw _off;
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
