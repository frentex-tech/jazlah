import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/cooking/data/cooking_repository.dart';
import 'package:jazlah/features/cooking/presentation/cooked_dishes_screen.dart';
import 'package:jazlah/features/cooking/presentation/cooking_providers.dart';
import 'package:jazlah/l10n/app_localizations_ar.dart';

import '../../helpers/catalog_fakes.dart';
import '../../helpers/fake_api.dart';
import '../../helpers/pump_screen.dart';

const Set<Feature> _on = {Feature.kitchens};

void main() {
  Future<void> settle(WidgetTester t) async {
    await t.pump(const Duration(seconds: 1));
    await t.pump(const Duration(seconds: 1));
  }

  group('the Services tab', () {
    testWidgets('flag off: no Services tab in the bar and no dishes tile', (t) async {
      await t.pumpScreen(const MainShell(location: Routes.home, child: SizedBox()));
      await settle(t);
      expect(find.text('الخدمات'), findsNothing);
      expect(find.text('الرئيسية'), findsOneWidget);
      expect(find.text('حسابي'), findsOneWidget);

      await t.pumpScreen(const ServicesTab());
      await settle(t);
      expect(find.text('الأطباق الجاهزة'), findsNothing);
    });

    testWidgets('flag on: the tab opens Services, its tile opens the dishes', (t) async {
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: SizedBox()),
        flags: _on,
      );
      await settle(t);
      await t.tap(find.text('الخدمات'));
      await settle(t);
      expect(find.text('route:${Routes.services}'), findsOneWidget);

      await t.pumpScreen(const ServicesTab(), flags: _on);
      await settle(t);
      await t.tap(find.text('الأطباق الجاهزة'));
      await settle(t);
      expect(find.text('route:${Routes.cookedDishes}'), findsOneWidget);
    });

    testWidgets('the active tab follows the location with Services in the bar', (t) async {
      await t.pumpScreen(
        const MainShell(location: Routes.orders, child: SizedBox()),
        flags: _on,
      );
      await settle(t);
      await t.tap(find.text('الرئيسية'));
      await settle(t);
      expect(find.text('route:${Routes.home}'), findsOneWidget);
    });
  });

  group('«الأطباق الجاهزة»', () {
    Future<void> pump(WidgetTester t, {FakeCatalog? catalog, CookingRepository? cooking}) async {
      await t.pumpScreen(
        const CookedDishesScreen(),
        flags: _on,
        overrides: [
          ...catalogOverrides(catalog ?? FakeCatalog()),
          cookingRepositoryProvider.overrideWithValue(cooking ?? MockCookingRepository(delay: Duration.zero)),
        ],
      );
      await settle(t);
    }

    testWidgets('the chips and the four dishes; a chip filters', (t) async {
      await pump(t);
      // The fifth chip («مشاوي») is past the screen edge, as in Figma.
      for (final chip in ['الكل', 'مندي', 'مظبي', 'كبسة']) {
        expect(find.text(chip), findsOneWidget, reason: chip);
      }
      for (final dish in ['مندي لحم', 'مظبي ضأن', 'كبسة لحم', 'مشاوي مشكّلة']) {
        expect(find.text(dish), findsOneWidget, reason: dish);
      }
      expect(find.text('يكفي 4 أشخاص · جاهز خلال 3 ساعات'), findsNWidgets(2));
      expect(find.text('ريب آي بقري طازج'), findsNothing);

      await t.tap(find.text('مندي'));
      await settle(t);
      expect(find.text('مندي لحم'), findsOneWidget);
      expect(find.text('مظبي ضأن'), findsNothing);
      expect(find.text('كبسة لحم'), findsNothing);
    });

    testWidgets('empty', (t) async {
      await pump(
        t,
        catalog: FakeCatalog(empty: true),
        cooking: MockCookingRepository(items: const [], delay: Duration.zero),
      );
      expect(find.text('لا توجد أطباق الآن'), findsOneWidget);
      expect(find.text('إعادة المحاولة'), findsNothing);
    });

    testWidgets('a failed list shows the error with a retry', (t) async {
      final catalog = FakeCatalog(productsMode: Mode.error);
      await pump(t, catalog: catalog);
      expect(find.text('تعذّر تحميل الأطباق'), findsOneWidget);
      catalog.productsMode = Mode.ok;
      await t.tap(find.text('إعادة المحاولة'));
      await settle(t);
      expect(find.text('مندي لحم'), findsOneWidget);
    });

    testWidgets('a failed GET /v1/public/dishes on the real client: the error state, no crash', (t) async {
      await pump(t, cooking: ApiCookingRepository(apiFor(FakeHttp((r) => apiError(500, 'INTERNAL')))));
      expect(t.takeException(), isNull);
      expect(find.text('مندي لحم'), findsNothing);
      expect(find.byType(CookedDishesScreen), findsOneWidget);
      expect(find.text('تعذّر تحميل الأطباق'), findsOneWidget);
      expect(find.text('إعادة المحاولة'), findsOneWidget);
    });

    testWidgets('flag off (a deep link): the feature-unavailable state, no dishes list', (t) async {
      await t.pumpScreen(const CookedDishesScreen(), overrides: catalogOverrides(FakeCatalog()));
      await settle(t);
      expect(find.text('الخدمة غير متاحة حاليًا'), findsOneWidget);
      expect(find.text('مندي لحم'), findsNothing);
      expect(find.text('الكل'), findsNothing);
    });
  });

  test('the cooked dishes stay out of the usual lists', () async {
    final repo = FakeCatalog();
    final all = await repo.products(
      (categoryId: null, vendorId: null, sort: ProductSort.popular, orderType: null, dishId: null),
      limit: 100,
    );
    expect(all.items.where((p) => p.dish != null), isEmpty);
    final mandi = await repo.products(
      (categoryId: null, vendorId: null, sort: ProductSort.popular, orderType: 'cooked', dishId: 'dish-mandi'),
    );
    expect(mandi.items.map((p) => p.id), ['p-jazlah-mandi']);
  });

  test('the card line: servings and when it can be ready', () {
    final l10n = AppLocalizationsAr();
    ProductCard card({int? serves, int? ready, LocalizedText? subtitle}) => ProductCard(
      id: 'p',
      vendorId: 'v',
      name: const LocalizedText('', ''),
      categoryId: 'c',
      isAvailable: true,
      servesPeople: serves,
      readyInMinutes: ready,
      subtitle: subtitle,
    );
    expect(productSubtitle(l10n, card(serves: 4, ready: 180), 'ar'), 'يكفي 4 أشخاص · جاهز خلال 3 ساعات');
    expect(productSubtitle(l10n, card(ready: 45), 'ar'), 'جاهز خلال 45 دقيقة');
    expect(productSubtitle(l10n, card(ready: 61), 'ar'), 'جاهز خلال ساعتين');
    expect(productSubtitle(l10n, card(subtitle: const LocalizedText('500 جم', '500 g')), 'ar'), '500 جم');
    expect(productSubtitle(l10n, card(), 'ar'), isNull);
    expect(MockCatalogRepository.cookedList, hasLength(4));
  });
}
