// Farm visits on a simulator or device with the in-memory repositories:
//   flutter test integration_test/visits_test.dart --flavor dev --dart-define=USE_MOCKS=true -d <device>
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:integration_test/integration_test.dart';
import 'package:jazlah/app/bootstrap.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/widgets/j_chip.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('list, book a free visit, see it, cancel it', (t) async {
    expect(Env.useMocks, isTrue, reason: 'run with --dart-define=USE_MOCKS=true');
    await const FlutterSecureStorage().deleteAll();
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    await prefs.setString('locale', 'ar');
    await prefs.setBool('onboardingSeen', true);
    await prefs.setBool('installed', true);
    await prefs.setString('location.selected', '{"lat":24.8,"lng":46.6,"line":"حي الملقا","covered":true}');

    Future<void> settle() async {
      await t.pump(const Duration(seconds: 1));
      await t.pumpAndSettle();
    }

    Future<void> waitFor(Finder f) async {
      for (var i = 0; i < 40 && f.evaluate().isEmpty; i++) {
        await t.pump(const Duration(milliseconds: 250));
      }
      await t.pumpAndSettle();
      expect(f, findsWidgets);
    }

    // Time for a screenshot from outside (`xcrun simctl io <device> screenshot`).
    Future<void> shot(String name) async {
      // The run's log tells the outside script when to shoot.
      // ignore: avoid_print
      print('SHOT $name');
      await Future<void>.delayed(const Duration(seconds: 3));
    }

    void go(String route) => GoRouter.of(t.element(find.byType(Scaffold).first)).go(route);

    await bootstrap(Flavor.dev);
    await settle();
    await t.enterText(find.byType(TextField), '501234567');
    await t.testTextInput.receiveAction(TextInputAction.done);
    await settle();
    await t.enterText(find.byType(TextField), '111111');
    await settle();
    await waitFor(find.text('إغلاق'));
    await t.tap(find.text('إغلاق'));
    await settle();

    go('/services/visits');
    await waitFor(find.text('مزرعة الوادي الأخضر'));
    await shot('list');

    await t.tap(find.text('مزرعة الوادي الأخضر'));
    await waitFor(find.byType(JChip));
    await shot('book-fee');

    go('/services/visits');
    await waitFor(find.text('مزارع النخيل'));
    await t.tap(find.text('مزارع النخيل'));
    await waitFor(find.byType(JChip));
    await t.tap(find.byType(JChip).first);
    await settle();
    await shot('book-free-filled');
    await t.tap(find.text('تأكيد الحجز'));
    await waitFor(find.text('إلغاء الحجز'));
    await shot('detail-booked');
    await t.scrollUntilVisible(find.text('إلغاء الحجز'), 200, scrollable: find.byType(Scrollable).first);
    await settle();
    await shot('detail-booked-bottom');

    await t.tap(find.text('إلغاء الحجز'));
    await waitFor(find.text('إلغاء الزيارة؟'));
    await shot('cancel-dialog');
    await t.tap(find.text('إيه، ألغِ'));
    await settle();
    await shot('detail-cancelled');

    go('/account/visits');
    await t.pump(const Duration(seconds: 3));
    await settle();
    await shot('my-visits');
    await t.tap(find.text('السابقة'));
    await waitFor(find.text('مزارع النخيل'));
    await shot('my-visits-past');
  });
}
