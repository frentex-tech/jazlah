import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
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
}

const List<Map<String, Object?>> _cuts = [
  {
    'cuttingStyleId': 'cut-mince',
    'name': {'ar': 'مفروم', 'en': 'Minced'},
    'extraPriceHalalas': 300,
  },
];
