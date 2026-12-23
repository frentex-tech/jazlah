import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart' show LocalizedText;
import 'package:jazlah/features/cms/data/cms_repository.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_popup.dart';
import 'package:jazlah/features/cms/presentation/cms_providers.dart';
import 'package:jazlah/features/cms/presentation/content_page_screen.dart';
import 'package:jazlah/features/cms/presentation/markdown_text.dart';
import 'package:jazlah/features/home/presentation/home_screen.dart';

import '../../helpers/catalog_fakes.dart';
import '../../helpers/fake_api.dart';
import '../../helpers/pump_screen.dart';

const Set<Feature> _on = {Feature.content};
const _popupTitle = 'توصيل مجاني لأول طلب';

class _Session extends SessionController {
  _Session(this.status);

  final SessionStatus status;

  @override
  SessionStatus build() => status;
}

/// One banner and one pop-up, both linking to occasions.
class _OccasionLinks extends MockCmsRepository {
  _OccasionLinks() : super(delay: Duration.zero);

  static const CmsLink _link = (kind: CmsLinkKind.occasions, id: null, url: null);

  @override
  Future<List<CmsBanner>> banners() async => const [
    (id: 'b9', imageArUrl: 'assets/images/butchers.jpg', imageEnUrl: 'assets/images/butchers.jpg', link: _link),
  ];

  @override
  Future<List<CmsPopup>> popups({required bool signedIn}) async => const [
    CmsPopup(
      id: 'p9',
      title: LocalizedText('ذبائح المناسبات', 'Occasions'),
      body: LocalizedText('اطلب ذبائح مناسبتك', 'Order for your occasion'),
      frequency: PopupFrequency.everyOpen,
      link: _link,
    ),
  ];
}

class _NoBanners extends MockCmsRepository {
  _NoBanners() : super(delay: Duration.zero);

  @override
  Future<List<CmsBanner>> banners() async => const [];
}

Future<void> _settle(WidgetTester t) async {
  for (var i = 0; i < 4; i++) {
    await t.pump(const Duration(milliseconds: 250));
  }
}

void main() {
  setUp(resetCmsPopupRun);

  group('popupDue (a guest on this device)', () {
    final now = DateTime.utc(2026, 12, 20, 12); // 15:00 in Riyadh

    test('once: never again after it was shown', () {
      expect(popupDue(PopupFrequency.once, null, now), isTrue);
      expect(popupDue(PopupFrequency.once, now.subtract(const Duration(days: 300)), now), isFalse);
    });

    test('daily: not again the same Riyadh day, again the next', () {
      expect(popupDue(PopupFrequency.daily, DateTime.utc(2026, 12, 19, 21, 30), now), isFalse, reason: '00:30 Riyadh');
      expect(popupDue(PopupFrequency.daily, DateTime.utc(2026, 12, 19, 20, 30), now), isTrue, reason: '23:30 before');
    });

    test('every open: always', () => expect(popupDue(PopupFrequency.everyOpen, now, now), isTrue));
  });

  group('pop-up on opening the app', () {
    late MockCmsRepository cms;
    late List<Uri> opened;

    List<dynamic> overrides(SessionStatus session) {
      cms = MockCmsRepository(delay: Duration.zero);
      opened = [];
      return [
        ...catalogOverrides(FakeCatalog()),
        cmsRepositoryProvider.overrideWithValue(cms),
        sessionProvider.overrideWith(() => _Session(session)),
        urlLauncherProvider.overrideWithValue((u) async {
          opened.add(u);
          return true;
        }),
      ];
    }

    Future<ProviderContainer> open(WidgetTester t, SessionStatus session, {Set<Feature> flags = _on}) async {
      final c = await t.pumpScreen(
        const MainShell(location: Routes.home, child: HomeScreen()),
        overrides: overrides(session),
        flags: flags,
      );
      await _settle(t);
      return c;
    }

    testWidgets('off: none (build 4)', (t) async {
      await open(t, SessionStatus.guest, flags: const {});
      expect(find.text(_popupTitle), findsNothing);
    });

    testWidgets('a guest: shown, and remembered on this device', (t) async {
      final c = await open(t, SessionStatus.guest);
      expect(find.text(_popupTitle), findsOneWidget);
      expect(c.read(prefsProvider).getString('cms.popup.p1'), isNotNull);
      await t.tap(find.text('إغلاق'));
      await _settle(t);
      expect(find.text(_popupTitle), findsNothing);
    });

    testWidgets('a guest: a «once» pop-up shown before on this device does not come back', (t) async {
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: HomeScreen()),
        overrides: overrides(SessionStatus.guest),
        flags: _on,
        prefs: {'locale': 'ar', 'onboardingSeen': true, 'cms.popup.p1': '2026-01-01T00:00:00.000Z'},
      );
      await _settle(t);
      expect(find.text(_popupTitle), findsNothing);
    });

    testWidgets('a customer: marked seen on the API; its button opens the link', (t) async {
      await open(t, SessionStatus.signedIn);
      expect(find.text(_popupTitle), findsOneWidget);
      expect(cms.seenIds, ['p1']);
      await t.tap(find.text('عرض'));
      await _settle(t);
      expect(find.text('route:/home/category/c-sheep'), findsOneWidget);
    });
  });

  group('home banners', () {
    Future<void> home(WidgetTester t, {Set<Feature> flags = _on, MockCmsRepository? repo}) async {
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: HomeScreen()),
        overrides: [
          ...catalogOverrides(FakeCatalog()),
          cmsRepositoryProvider.overrideWithValue(repo ?? MockCmsRepository(delay: Duration.zero)),
        ],
        flags: flags,
        // The pop-up was shown before, so it doesn't cover the banners.
        prefs: {'locale': 'ar', 'onboardingSeen': true, 'cms.popup.p1': '2026-01-01T00:00:00.000Z'},
      );
      await _settle(t);
    }

    testWidgets('off: the brand promos', (t) async {
      await home(t, flags: const {});
      expect(find.text('اطلب واجمع نقاط الولاء'), findsOneWidget);
    });

    testWidgets('on: the managed images, a tap opens the link', (t) async {
      await home(t);
      expect(find.text('اطلب واجمع نقاط الولاء'), findsNothing);
      await t.tapAt(t.getCenter(find.byType(PageView)));
      await _settle(t);
      expect(find.text('route:/home/category/c-sheep'), findsOneWidget);
    });

    testWidgets('on with none live: no banner row', (t) async {
      await home(t, repo: _NoBanners());
      expect(find.byType(PageView), findsNothing);
    });
  });

  group('occasions links', () {
    Future<void> home(WidgetTester t, Set<Feature> flags) async {
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: HomeScreen()),
        overrides: [
          ...catalogOverrides(FakeCatalog()),
          cmsRepositoryProvider.overrideWithValue(_OccasionLinks()),
          sessionProvider.overrideWith(() => _Session(SessionStatus.guest)),
        ],
        flags: flags,
      );
      await _settle(t);
    }

    testWidgets('occasions off: its banner and pop-up are hidden', (t) async {
      await home(t, _on);
      expect(find.text('اطلب ذبائح مناسبتك'), findsNothing);
      expect(find.byType(PageView), findsNothing);
    });

    testWidgets('occasions on: shown', (t) async {
      await home(t, {..._on, Feature.occasions});
      expect(find.text('اطلب ذبائح مناسبتك'), findsOneWidget);
      await t.tap(find.text('إغلاق'));
      await _settle(t);
      expect(find.byType(PageView), findsOneWidget);
    });
  });

  group('static pages', () {
    testWidgets('the FAQ in the app, its markdown rendered', (t) async {
      await t.pumpPushed(
        const ContentPageScreen(slug: PageSlug.faq),
        overrides: [cmsRepositoryProvider.overrideWithValue(MockCmsRepository(delay: Duration.zero))],
        flags: _on,
      );
      await _settle(t);
      expect(find.text('الأسئلة الشائعة'), findsOneWidget);
      expect(find.text('كيف أطلب؟'), findsOneWidget);
      expect(find.textContaining('أضفه للسلة', findRichText: true), findsOneWidget);
    });

    testWidgets('not written yet (NOT_FOUND): the website page opens instead', (t) async {
      final opened = <Uri>[];
      await t.pumpPushed(
        const ContentPageScreen(slug: PageSlug.terms),
        overrides: [
          cmsRepositoryProvider.overrideWithValue(MockCmsRepository(delay: Duration.zero)),
          urlLauncherProvider.overrideWithValue((u) async {
            opened.add(u);
            return true;
          }),
        ],
        flags: _on,
      );
      await _settle(t);
      expect(opened, [Uri.parse('https://jazla-sa.com/ar/terms/')]);
      expect(find.text('root'), findsOneWidget);
    });
  });

  group('ApiCmsRepository', () {
    late FakeHttp http;
    ApiCmsRepository repo(Object? Function(RequestOptions) answer) {
      http = FakeHttp(answer);
      return ApiCmsRepository(JazlaApi(dio: Dio(BaseOptions(baseUrl: 'http://api.test'))..httpClientAdapter = http));
    }

    Map<String, Object?> popupJson(String id, String frequency, {Object? link}) => {
      'id': id,
      'titleAr': 'عنوان',
      'titleEn': 'Title',
      'bodyAr': 'نص',
      'bodyEn': 'Body',
      'imageUrl': null,
      'link': link,
      'frequency': frequency,
    };

    test('banners: images per language and links; an unknown link kind opens nothing', () async {
      final b = await repo(
        (_) => {
          'items': [
            {
              'id': 'b1',
              'imageArUrl': 'https://cdn/ar.jpg',
              'imageEnUrl': 'https://cdn/en.jpg',
              'link': {'kind': 'store', 'id': 'v1', 'url': null},
            },
            {
              'id': 'b2',
              'imageArUrl': 'https://cdn/ar2.jpg',
              'imageEnUrl': 'https://cdn/en2.jpg',
              'link': {'kind': 'lottery', 'id': null, 'url': null},
            },
          ],
        },
      ).banners();
      expect(b.first, (
        id: 'b1',
        imageArUrl: 'https://cdn/ar.jpg',
        imageEnUrl: 'https://cdn/en.jpg',
        link: (kind: CmsLinkKind.store, id: 'v1', url: null),
      ));
      expect(b.last.link, isNull);
      expect(http.to('/v1/public/cms/banners'), hasLength(1));
    });

    test('pop-ups: the customer route when signed in, the public one for a guest; seen', () async {
      final api = repo(
        (r) => r.path.endsWith('/seen')
            ? const HttpAnswer(204, '')
            : {
                'items': [popupJson('p1', 'every_open')],
              },
      );
      final mine = await api.popups(signedIn: true);
      expect(mine.single.frequency, PopupFrequency.everyOpen);
      expect(mine.single.title.en, 'Title');
      await api.popups(signedIn: false);
      await api.seen('p1');
      expect(http.to('/v1/customer/cms/popups'), hasLength(1));
      expect(http.to('/v1/public/cms/popups'), hasLength(1));
      expect(http.to('/v1/customer/cms/popups/p1/seen').single.method, 'POST');
    });

    test('a page; NOT_FOUND until written', () async {
      final page = await repo(
        (_) => {
          'slug': 'faq',
          'contentAr': '## سؤال',
          'contentEn': '## Question',
          'version': 4,
          'updatedAt': '2026-12-20T09:00:00.000Z',
        },
      ).page(PageSlug.faq);
      expect((page.content.en, page.version), ('## Question', 4));
      expect(http.to('/v1/public/pages/faq'), hasLength(1));
      await expectLater(
        repo((_) => apiError(404, 'NOT_FOUND')).page(PageSlug.terms),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', 'NOT_FOUND')),
      );
    });
  });

  testWidgets('markdown: headings, lists, bold and link text', (t) async {
    await t.pumpScreen(
      const Material(
        child: MarkdownText('# عنوان\nسطر **عريض** و[رابط](https://x.y)\n\n- أول\n1. ثاني'),
      ),
    );
    expect(find.text('عنوان'), findsOneWidget);
    expect(find.textContaining('سطر عريض ورابط', findRichText: true), findsOneWidget);
    expect(find.text('•'), findsOneWidget);
    expect(find.text('1.'), findsOneWidget);
  });
}
