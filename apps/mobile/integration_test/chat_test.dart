// The chat on a simulator or device with the in-memory repositories:
//   flutter test integration_test/chat_test.dart --flavor dev --dart-define=USE_MOCKS=true -d <device>
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:integration_test/integration_test.dart';
import 'package:jazlah/app/bootstrap.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/chat/presentation/chat_bubbles.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('sign in, open a chat, send, block and unblock', (t) async {
    expect(Env.useMocks, isTrue, reason: 'run with --dart-define=USE_MOCKS=true');
    await const FlutterSecureStorage().deleteAll();
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    await prefs.setString('locale', 'ar');
    await prefs.setBool('onboardingSeen', true);
    await prefs.setBool('installed', true);
    await prefs.setString('location.selected', '{"lat":24.8,"lng":46.6,"line":"حي الملقا","covered":true}');

    // The mock repositories answer after a short delay that pumpAndSettle alone does not wait for.
    Future<void> settle() async {
      await t.pump(const Duration(seconds: 1));
      await t.pumpAndSettle();
    }

    // The mock answers and the campaign pop-up come in their own time, on a real clock.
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
      await Future<void>.delayed(const Duration(seconds: 2));
    }

    await bootstrap(Flavor.dev);
    await settle();
    await t.enterText(find.byType(TextField), '501234567');
    await t.testTextInput.receiveAction(TextInputAction.done);
    await settle();
    await t.enterText(find.byType(TextField), '111111');
    await settle();

    // The mocks' campaign pop-up covers the app after sign-in.
    await waitFor(find.text('إغلاق'));
    await t.tap(find.text('إغلاق'));
    await settle();

    // By route: the Services row that opens the list comes with #152.
    GoRouter.of(t.element(find.byType(Scaffold).first)).go('/services/chats');
    await settle();
    expect(find.text('المحادثات'), findsWidgets);
    await waitFor(find.text('مؤسسة وادي الخير للأعلاف'));
    await shot('list');

    await t.tap(find.text('مؤسسة وادي الخير للأعلاف'));
    await settle();
    await waitFor(find.byType(MessageBubble));
    await shot('chat');

    await t.showKeyboard(find.byType(TextField));
    await settle();
    await t.enterText(find.byType(TextField), 'أحتاج 40 حزمة');
    await settle();
    await shot('keyboard');
    await t.tap(find.bySemanticsLabel('إرسال'));
    await settle();
    expect(find.widgetWithText(MessageBubble, 'أحتاج 40 حزمة'), findsOneWidget);
    await shot('sent');

    FocusManager.instance.primaryFocus?.unfocus();
    await settle();
    await t.tap(find.bySemanticsLabel('خيارات المحادثة'));
    await settle();
    await shot('options');
    await t.tap(find.text('حظر المستخدم'));
    await settle();
    await shot('block');
    await t.tap(find.text('حظر'));
    await settle();
    expect(find.byType(TextField), findsNothing);
    await shot('blocked');
    await t.tap(find.text('إلغاء الحظر'));
    await settle();
    expect(find.byType(TextField), findsOneWidget);
  });
}
