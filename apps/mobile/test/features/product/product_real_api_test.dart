import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/product/data/product_repository.dart';
import 'package:jazlah/features/product/presentation/product_screen.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/pump_screen.dart';

/// STF-MOB-3 #56 on the real API wiring: ApiProductRepository over a fake HTTP layer answering
/// GET /v1/public/products/{id} (openapi PublicProductResponseDto) with an incompatible cutting × packaging pair.

FakeHttp _server() => FakeHttp(
  (r) => r.path == '/v1/public/products/p1'
      ? productJson(
          'p1',
          cuttings: [
            {'cuttingStyleId': 'cut-mince', 'name': ar('مفروم'), 'extraPriceHalalas': 300},
            {'cuttingStyleId': 'cut-quarters', 'name': ar('أرباع'), 'extraPriceHalalas': 0},
          ],
          packagings: [
            {'packaging': 'trays', 'extraPriceHalalas': 0},
            {'packaging': 'vacuum', 'extraPriceHalalas': 500},
          ],
          incompatiblePairs: [
            {'cuttingStyleId': 'cut-mince', 'packaging': 'trays'},
          ],
        )
      : null,
);

final Finder _page = find.descendant(of: find.byType(SingleChildScrollView), matching: find.byType(Scrollable)).first;

Future<void> _tap(WidgetTester t, String text) async {
  await t.scrollUntilVisible(find.text(text), 200, scrollable: _page);
  await t.tap(find.text(text));
  await t.pump();
}

JRadio _radio(WidgetTester t, String label) => t.widget<JRadio>(find.widgetWithText(JRadio, label));

void main() {
  testWidgets('an incompatible cut and packaging (from the API) cannot be selected together', (t) async {
    await t.pumpScreen(const ProductScreen(id: 'p1'), overrides: [apiOn(_server())]);
    await t.pump(const Duration(seconds: 1));
    await t.pump();

    // Trays first, then the mince cut that does not go with it: the trays are cleared.
    await _tap(t, 'أطباق');
    expect(_radio(t, 'أطباق').checked, isTrue);
    await _tap(t, 'مفروم');
    expect(_radio(t, 'أطباق').checked, isFalse);
    expect(_radio(t, 'أطباق').onTap, isNull); // disabled, not just an error afterwards
    expect(find.text('غير متاح مع التقطيع المختار: المفروم'), findsOneWidget);

    // Tapping it changes nothing; the compatible packaging still can be chosen.
    await t.tap(find.text('أطباق'));
    await t.pump();
    expect(_radio(t, 'أطباق').checked, isFalse);
    await _tap(t, 'تغليف مفرغ');
    expect(_radio(t, 'تغليف مفرغ').checked, isTrue);

    // Another cut makes the trays selectable again.
    await _tap(t, 'أرباع');
    expect(_radio(t, 'أطباق').onTap, isNotNull);
  });

  group('the points an order earns (LOY-API-1)', () {
    Future<void> open(WidgetTester t, int? points) async {
      final json = {...productJson('p1', cuttings: _cuts), 'pointsToEarn': points};
      await t.pumpScreen(
        const ProductScreen(id: 'p1'),
        overrides: [apiOn(FakeHttp((r) => r.path == '/v1/public/products/p1' ? json : null))],
      );
      await t.pump(const Duration(seconds: 1));
      await t.pump();
    }

    testWidgets('under the total, the API number as it is: the app never counts points (QA6 U-5)', (t) async {
      await open(t, 1450);
      expect(find.text('تكسب 1450 نقطة'), findsOneWidget);
      await _tap(t, 'مفروم'); // +3.00
      expect(find.text('تكسب 1450 نقطة'), findsOneWidget);
    });

    testWidgets('nothing while loyalty is off (null)', (t) async {
      await open(t, null);
      expect(find.textContaining('تكسب'), findsNothing);
    });

    testWidgets('on the card under the price; none without the number', (t) async {
      ProductCard card(int? points) => ProductCard(
        id: 'p$points',
        vendorId: 'v',
        name: const LocalizedText('ريب آي', 'Ribeye'),
        categoryId: 'c',
        isAvailable: true,
        minPriceHalalas: 8900,
        pointsToEarn: points,
      );
      await t.pumpScreen(
        Row(
          children: [
            for (final p in [178, null, 0]) SizedBox(width: 130, height: 320, child: ProductTile(card(p))),
          ],
        ),
      );
      expect(find.text('تكسب 178 نقطة'), findsOneWidget);
      expect(find.textContaining('تكسب'), findsOneWidget);
    });
  });

  group('cooking on the detail (KIT #126 §5.4–§5.5)', () {
    test('a carcass with cook options: cookOptions and cookAvailability as the API sends them', () async {
      final http = FakeHttp(
        (r) => productJson(
          'p1',
          cookOptions: [
            {'dishId': 'd1', 'name': ar('كبسة', 'Kabsa'), 'servesPeople': 6, 'extraPriceHalalas': 6000},
          ],
          cookAvailability: {'earliestDate': '2026-12-24', 'sameDayCutoff': '18:00'},
          readyInMinutes: 1500,
        ),
      );
      final p = await ApiProductRepository(apiFor(http)).product('p1');
      final o = p.cookOptions.single;
      expect((o.dishId, o.name.ar, o.name.en, o.servesPeople, o.extraHalalas), ('d1', 'كبسة', 'Kabsa', 6, 6000));
      expect((p.cookAvailability!.earliestDate, p.cookAvailability!.sameDayCutoff), ('2026-12-24', '18:00'));
      expect(p.dish, isNull);
      expect(p.readyInMinutes, 1500);
    });

    test('a cooked dish: dish, servesPeople and readyInMinutes; a null sameDayCutoff stays null', () async {
      final http = FakeHttp(
        (r) => productJson(
          'p2',
          dish: dishJson('d1', 'مندي لحم'),
          servesPeople: 4,
          readyInMinutes: 180,
          cookAvailability: {'earliestDate': '2026-12-23', 'sameDayCutoff': null},
        ),
      );
      final p = await ApiProductRepository(apiFor(http)).product('p2');
      expect((p.dish!.id, p.dish!.name.ar), ('d1', 'مندي لحم'));
      expect((p.servesPeople, p.readyInMinutes), (4, 180));
      expect(p.cookOptions, isEmpty);
      expect((p.cookAvailability!.earliestDate, p.cookAvailability!.sameDayCutoff), ('2026-12-23', null));
    });

    test('a plain product: no cooking at all', () async {
      final p = await ApiProductRepository(apiFor(FakeHttp((r) => productJson('p3')))).product('p3');
      expect(p.cookOptions, isEmpty);
      expect((p.cookAvailability, p.dish, p.servesPeople), (null, null, null));
    });
  });
}

const List<Map<String, Object?>> _cuts = [
  {
    'cuttingStyleId': 'cut-mince',
    'name': {'ar': 'مفروم', 'en': 'Minced'},
    'extraPriceHalalas': 300,
  },
];
