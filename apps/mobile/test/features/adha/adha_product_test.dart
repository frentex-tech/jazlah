import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/presentation/adha_day_screen.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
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
      await tap(t, 'من 07:00 إلى 11:00');
      await tap(t, 'أرباع');
      await tap(t, 'متابعة');

      expect(find.byType(AdhaDayScreen), findsNothing);
      expect(find.text('الأحد 16 مايو · من 07:00 إلى 11:00'), findsOneWidget);
      expect(find.text('اختر فترة الذبح للمتابعة.'), findsNothing);
      expect(radio(t, 'أرباع').checked, isTrue, reason: 'the cut chosen with the day');
      expect(radio(t, 'مفروم ومقطّع صغير').onTap, isNull);
      expect(find.text('هذا التقطيع غير متاح في هذا اليوم'), findsOneWidget);
      expect(add(t).onPressed, isNotNull);
      expect(find.textContaining(RegExp(r'\d{4}-\d{2}-\d{2}')), findsNothing);
    });
  });
}
