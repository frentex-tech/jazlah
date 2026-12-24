import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/features/auth/domain/otp_challenge.dart';
import 'package:jazlah/features/auth/presentation/complete_profile_screen.dart';
import 'package:jazlah/features/auth/presentation/onboarding_screen.dart';
import 'package:jazlah/features/auth/presentation/otp_screen.dart';
import 'package:jazlah/features/auth/presentation/phone_screen.dart';
import 'package:jazlah/features/auth/presentation/widgets/auth_parts.dart';

import '../../helpers/pump_screen.dart';

// QA O-1: the 1.0 sign-in screens overflowed with the keyboard up and at 320×568, and the onboarding loading state
// overflowed at 320×568.
void main() {
  const challenge = OtpChallenge(phone: '551234567', resendAfter: Duration(seconds: 60), codeLength: 6);
  final screens = <String, Widget>{
    'phone': const PhoneScreen(),
    'otp': const OtpScreen(challenge: challenge),
    'profile': const CompleteProfileScreen(),
  };

  for (final MapEntry(key: name, value: screen) in screens.entries) {
    for (final (size, keyboard) in [
      (const Size(320, 568), 0.0),
      (const Size(320, 568), 260.0),
      (const Size(402, 874), 336.0),
    ]) {
      testWidgets('$name at ${size.width.toInt()}×${size.height.toInt()}, keyboard $keyboard: no overflow', (t) async {
        await t.pumpScreen(screen);
        t.view
          ..physicalSize = size
          ..viewInsets = FakeViewPadding(bottom: keyboard);
        addTearDown(t.view.resetViewInsets);
        await t.pump();
        await t.pump(const Duration(seconds: 1));
        expect(t.takeException(), isNull);
      });
    }
  }

  // The test font measures true; on a phone the Arabic text ran taller than its intrinsic height. This child does too.
  testWidgets('PinnedBottomBody: a child taller than its intrinsic height scrolls instead of overflowing', (t) async {
    await t.pumpScreen(
      const Scaffold(
        body: PinnedBottomBody(
          children: [_ShortIntrinsic(child: SizedBox(height: 600))],
          bottom: SizedBox(height: 48),
        ),
      ),
    );
    t.view.physicalSize = const Size(320, 568);
    await t.pump();
    expect(t.takeException(), isNull);
  });

  testWidgets('onboarding loading at 320×568: no overflow', (t) async {
    await t.pumpScreen(const OnboardingScreen(loading: true));
    t.view.physicalSize = const Size(320, 568);
    await t.pump();
    expect(t.takeException(), isNull);
  });
}

class _ShortIntrinsic extends SingleChildRenderObjectWidget {
  const _ShortIntrinsic({super.child});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderShortIntrinsic();
}

class _RenderShortIntrinsic extends RenderProxyBox {
  @override
  double computeMaxIntrinsicHeight(double width) => 0;

  @override
  double computeMinIntrinsicHeight(double width) => 0;
}
