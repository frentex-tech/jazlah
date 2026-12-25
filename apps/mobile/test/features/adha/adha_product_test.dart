import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/presentation/adha_day_screen.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/features/product/presentation/product_providers.dart';
import 'package:jazlah/features/product/presentation/product_screen.dart';

import '../../helpers/pump_screen.dart';

void main() {
  group('Adha on the product page', () {
    Future<void> pump(WidgetTester t, String id) async {
      await t.pumpScreen(
        ProductScreen(id: id),
        flags: const {Feature.adha},
        overrides: [
          productRepositoryProvider.overrideWithValue(MockProductRepository(delay: Duration.zero)),
          adhaRepositoryProvider.overrideWithValue(MockAdhaRepository(delay: Duration.zero)),
        ],
        routes: [
          GoRoute(
            path: Routes.adhaDays,
            builder: (_, s) => AdhaDayScreen(
              vendorId: s.uri.queryParameters['vendorId']!,
              productId: s.uri.queryParameters['productId'],
            ),
          ),
        ],
      );
      await t.pump();
    }

    JButton add(WidgetTester t) => t.widget<JButton>(find.widgetWithText(JButton, 'أضف إلى السلة'));
    JRadio radio(WidgetTester t, String label) => t.widget<JRadio>(find.widgetWithText(JRadio, label));
    Future<void> tap(WidgetTester t, String text) async {
      await t.ensureVisible(find.text(text));
      await t.tap(find.text(text));
      await t.pumpAndSettle();
    }

    // QA N-1: the cooking earliest day is no season day; the booking card shows the day.
    testWidgets('a cook option on an Adha product shows no «أقرب يوم للتوصيل»', (t) async {
      await t.pumpScreen(
        const ProductScreen(id: 'p-adha-cook'),
        flags: const {Feature.adha},
        overrides: [
          productRepositoryProvider.overrideWithValue(_AdhaCookRepo()),
          adhaRepositoryProvider.overrideWithValue(MockAdhaRepository(delay: Duration.zero)),
        ],
      );
      await t.pump();
      expect(find.text('يوم الذبح'), findsOneWidget);
      await tap(t, 'مندي');
      expect(find.textContaining('أقرب يوم للتوصيل'), findsNothing);
    });

    testWidgets('a non-Adha product has no day card', (t) async {
      await pump(t, 'p-falah-ribeye');
      expect(find.text('يوم الذبح'), findsNothing);
      expect(find.text('اختر يوم الذبح'), findsNothing);
    });

    testWidgets('add waits for a day; the chosen day limits the cuts and enables add', (t) async {
      await pump(t, 'p-falah-adha-naimi');
      expect(find.text('يوم الذبح'), findsOneWidget);
      expect(find.text('اختر يوم الذبح'), findsOneWidget);
      expect(find.text('اختر فترة الذبح للمتابعة.'), findsOneWidget);
      expect(add(t).onPressed, isNull);
      // Before a day, every cut can be picked.
      expect(radio(t, 'مفروم ومقطّع صغير').onTap, isNotNull);

      await tap(t, 'يوم الذبح');
      await tap(t, 'يوم العيد · الأحد 16 مايو');
      await tap(t, 'من 1:00 م إلى 5:00 م');
      await tap(t, 'أرباع');
      await tap(t, 'متابعة');

      expect(find.byType(AdhaDayScreen), findsNothing);
      expect(find.text('الأحد 16 مايو · من 1:00 م إلى 5:00 م'), findsOneWidget);
      expect(find.text('اختر فترة الذبح للمتابعة.'), findsNothing);
      expect(radio(t, 'أرباع').checked, isTrue, reason: 'the cut chosen with the day');
      expect(radio(t, 'مفروم ومقطّع صغير').onTap, isNull);
      expect(find.text('هذا التقطيع غير متاح في هذا اليوم'), findsOneWidget);
      expect(add(t).onPressed, isNotNull);
      expect(find.textContaining(RegExp(r'\d{4}-\d{2}-\d{2}')), findsNothing);
    });
  });
}

class _AdhaCookRepo extends MockProductRepository {
  _AdhaCookRepo() : super(delay: Duration.zero);

  @override
  Future<ProductDetail> product(String id) async => const ProductDetail(
    id: 'p-adha-cook',
    vendorId: 'v-falah',
    name: LocalizedText('أضحية نعيمي', 'Naimi Adha'),
    sizes: [ProductSize(id: 'sz', grams: 20000, priceHalalas: 145050)],
    cookOptions: [CookOption(dishId: 'mandi', name: LocalizedText('مندي', 'Mandi'), extraHalalas: 6000)],
    cookAvailability: CookAvailability(earliestDate: '2026-12-26'),
    orderType: 'adha',
  );
}
