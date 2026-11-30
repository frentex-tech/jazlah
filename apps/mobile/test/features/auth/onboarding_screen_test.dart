import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/features/auth/presentation/onboarding_controller.dart';
import 'package:jazlah/features/auth/presentation/onboarding_screen.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';

import '../../helpers/pump_screen.dart';

void main() {
  testWidgets('next walks the three slides; the last has no skip and starts sign-in', (t) async {
    final c = await t.pumpScreen(const OnboardingScreen(), prefs: {'locale': 'ar'});
    expect(c.read(onboardingSeenProvider), isFalse);
    expect(find.text('لحوم طازجة من أفضل المتاجر'), findsOneWidget);

    await t.tap(find.text('التالي'));
    await t.pumpAndSettle();
    expect(find.text('وصّل طلبك في يومك'), findsOneWidget);

    await t.dragFrom(const Offset(195, 200), const Offset(400, 0)); // on the photo; RTL: next comes from the left
    await t.pumpAndSettle();
    expect(find.text('لكل مناسبة ما يناسبها'), findsOneWidget);
    expect(find.text('تخطي').hitTestable(), findsNothing);

    await t.tap(find.text('ابدأ الآن'));
    await t.pumpAndSettle();
    expect(c.read(onboardingSeenProvider), isTrue);
    expect(c.read(sessionProvider), SessionStatus.signedOut);
  });

  testWidgets('skip browses as a guest', (t) async {
    final c = await t.pumpScreen(const OnboardingScreen(), prefs: {'locale': 'ar'});
    await t.tap(find.text('تخطي'));
    await t.pumpAndSettle();
    expect(c.read(sessionProvider), SessionStatus.guest);
    expect(c.read(onboardingSeenProvider), isTrue);
  });

  testWidgets('English: the pages go the other way, and a fling on the text turns them too', (t) async {
    await t.pumpScreen(const OnboardingScreen(), prefs: {'locale': 'en'});
    await t.dragFrom(const Offset(195, 200), const Offset(-400, 0));
    await t.pumpAndSettle();
    expect(find.text('Delivered on your day'), findsOneWidget);

    await t.fling(find.text('Delivered on your day'), const Offset(-300, 0), 1000);
    await t.pumpAndSettle();
    expect(find.text('Get started'), findsOneWidget);
  });

  testWidgets('a small phone at twice the text size scrolls the text instead of covering the brand row', (t) async {
    await t.pumpScreen(const OnboardingScreen(), prefs: {'locale': 'ar'});
    // After pumpScreen, which sets its own 390x844 view.
    t.view
      ..physicalSize = const Size(360, 640)
      ..devicePixelRatio = 1;
    t.platformDispatcher.textScaleFactorTestValue = 2;
    addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
    await t.pumpAndSettle();
    expect(t.takeException(), isNull);
    expect(find.text('English').hitTestable(), findsOneWidget); // the language pill stays reachable
    await t.scrollUntilVisible(find.text('تخطي'), 200, scrollable: find.byType(Scrollable).last);
    expect(find.text('التالي').hitTestable(), findsOneWidget);
  });
}
