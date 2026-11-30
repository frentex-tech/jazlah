import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/features/auth/presentation/onboarding_controller.dart';
import 'package:jazlah/features/auth/presentation/onboarding_screen.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';

import '../../helpers/pump_screen.dart';

void main() {
  testWidgets('next walks the three slides; the last has no skip and starts sign-in', (t) async {
    final c = await t.pumpScreen(const OnboardingScreen());
    expect(find.text('لحوم طازجة من أفضل المتاجر'), findsOneWidget);

    await t.tap(find.text('التالي'));
    await t.pumpAndSettle();
    expect(find.text('وصّل طلبك في يومك'), findsOneWidget);

    await t.drag(find.byType(PageView), const Offset(400, 0)); // RTL: the next page comes from the left
    await t.pumpAndSettle();
    expect(find.text('لكل مناسبة ما يناسبها'), findsOneWidget);
    expect(find.text('تخطي').hitTestable(), findsNothing);

    await t.tap(find.text('ابدأ الآن'));
    await t.pumpAndSettle();
    expect(c.read(onboardingSeenProvider), isTrue);
  });

  testWidgets('skip browses as a guest', (t) async {
    final c = await t.pumpScreen(const OnboardingScreen());
    await t.tap(find.text('تخطي'));
    await t.pumpAndSettle();
    expect(c.read(sessionProvider), SessionStatus.guest);
    expect(c.read(onboardingSeenProvider), isTrue);
  });
}
