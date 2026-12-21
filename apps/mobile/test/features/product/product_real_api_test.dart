import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/product/domain/product.dart';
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

    testWidgets('under the total, following it as the options change', (t) async {
      // 1,450 points on the 1,450.00 from-price: one a riyal.
      await open(t, 1450);
      expect(find.text('تكسب 1450 نقطة'), findsOneWidget);
      await _tap(t, 'مفروم'); // +3.00
      expect(find.text('تكسب 1453 نقطة'), findsOneWidget);
    });

    testWidgets('nothing while loyalty is off (null)', (t) async {
      await open(t, null);
      expect(find.textContaining('تكسب'), findsNothing);
    });
  });

  test('pointsFor: whole riyals of the total times the rate in the from-price points', () {
    const p = ProductDetail(
      id: 'p',
      vendorId: 'v',
      name: LocalizedText('x', 'x'),
      sizes: [],
      pointsToEarn: 98, // 49.50 from-price, 2 a riyal: 49 × 2
      minPriceHalalas: 4950,
    );
    expect(p.pointsFor(4950), 98);
    expect(p.pointsFor(11399), 226, reason: '113 whole riyals × 2');
    const off = ProductDetail(id: 'p', vendorId: 'v', name: LocalizedText('x', 'x'), sizes: [], minPriceHalalas: 4950);
    expect(off.pointsFor(4950), isNull);
  });
}

const List<Map<String, Object?>> _cuts = [
  {
    'cuttingStyleId': 'cut-mince',
    'name': {'ar': 'مفروم', 'en': 'Minced'},
    'extraPriceHalalas': 300,
  },
];
