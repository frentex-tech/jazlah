import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/domain/otp_challenge.dart';
import 'package:jazlah/features/auth/presentation/otp_screen.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';

import '../../helpers/fakes.dart';
import '../../helpers/focus.dart';
import '../../helpers/pump_screen.dart';

void main() {
  const challenge = OtpChallenge(phone: '551234567', resendAfter: Duration(seconds: 60), codeLength: 6);

  testWidgets('resend is disabled with a countdown and enables after 60 s', (t) async {
    await t.pumpScreen(const OtpScreen(challenge: challenge));
    JButton resend() => t.widget<JButton>(find.byWidgetPredicate((w) => w is JButton && w.size == JButtonSize.s));

    expect(find.text('إعادة الإرسال بعد 01:00'), findsOneWidget);
    expect(resend().onPressed, isNull);

    await t.pump(const Duration(seconds: 59));
    expect(find.text('إعادة الإرسال بعد 00:01'), findsOneWidget);
    expect(resend().onPressed, isNull);

    await t.pump(const Duration(seconds: 1));
    expect(find.text('إعادة إرسال الرمز'), findsOneWidget);
    expect(resend().onPressed, isNotNull);
  });

  testWidgets('a wrong code shows the error; the right one signs in', (t) async {
    final tokens = MemoryTokens();
    final container = await t.pumpScreen(
      const OtpScreen(challenge: challenge),
      overrides: [authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens))],
    );
    await t.enterText(find.byType(TextField), '000000');
    await t.pump(const Duration(seconds: 1));
    expect(find.text('الرمز غير صحيح، حاول مرة أخرى'), findsOneWidget);

    await t.enterText(find.byType(TextField), '111111');
    await t.pump(const Duration(seconds: 1));
    await t.pumpAndSettle();
    expect(tokens.tokens, isNotNull);
    expect(container.read(sessionProvider), SessionStatus.signedIn);
    expect(find.text('route:/home'), findsOneWidget);
  });

  testWidgets("a staff member's phone: the API's message under the code, not «wrong code», no sign-in", (t) async {
    final tokens = MemoryTokens();
    final container = await t.pumpScreen(
      const OtpScreen(challenge: challenge),
      overrides: [authRepositoryProvider.overrideWithValue(_Staff(tokens))],
    );
    await t.enterText(find.byType(TextField), '111111');
    await t.pump(const Duration(seconds: 1));
    expect(find.text('الرقم مسجّل كموظف، استخدم رقم ثاني للطلب'), findsOneWidget);
    expect(find.text('الرمز غير صحيح، حاول مرة أخرى'), findsNothing);
    expect(tokens.tokens, isNull);
    expect(container.read(sessionProvider), isNot(SessionStatus.signedIn));
  });

  testWidgets('signing in from the cart opens it over home, so back lands on home', (t) async {
    await t.pumpScreen(
      const OtpScreen(challenge: challenge, next: '/cart'),
      overrides: [authRepositoryProvider.overrideWithValue(MockAuthRepository(MemoryTokens()))],
    );
    await t.enterText(find.byType(TextField), '111111');
    await t.pump(const Duration(seconds: 1));
    await t.pumpAndSettle();
    expect(find.text('route:/cart'), findsOneWidget);

    await t.binding.handlePopRoute(); // system back
    await t.pumpAndSettle();
    expect(find.text('route:/home'), findsOneWidget);
  });

  testWidgets('the keyboard is released once the code signs in', (t) async {
    final tokens = MemoryTokens();
    await t.pumpScreen(
      const OtpScreen(challenge: challenge),
      overrides: [authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens))],
    );
    await t.enterText(find.byType(TextField), '111111');
    await t.pump(const Duration(seconds: 1));
    await t.pumpAndSettle();
    expect(find.text('route:/home'), findsOneWidget);
    expect(anyFieldFocused(t), isFalse);
  });

  testWidgets('a wrong code keeps the focus so it can be corrected', (t) async {
    final tokens = MemoryTokens();
    await t.pumpScreen(
      const OtpScreen(challenge: challenge),
      overrides: [authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens))],
    );
    await t.enterText(find.byType(TextField), '000000');
    await t.pump(const Duration(seconds: 1));
    expect(find.text('الرمز غير صحيح، حاول مرة أخرى'), findsOneWidget);
    expect(anyFieldFocused(t), isTrue);
  });

  testWidgets('devCode absent does not show the verification code sheet', (t) async {
    await t.pumpScreen(const OtpScreen(challenge: challenge));
    await t.pumpAndSettle();
    expect(find.text('استخدام هذا الرمز'), findsNothing);
    expect(find.text('نسخ'), findsNothing);
  });

  testWidgets('devCode present shows the sheet, copies code, and fills & submits on use', (t) async {
    String? copied;
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'Clipboard.setData') {
          copied = (call.arguments as Map<Object?, Object?>)['text'] as String?;
        }
        return null;
      },
    );
    addTearDown(
      () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
        SystemChannels.platform,
        null,
      ),
    );

    final tokens = MemoryTokens();
    const devChallenge = OtpChallenge(
      phone: '551234567',
      resendAfter: Duration(seconds: 60),
      codeLength: 6,
      devCode: '111111',
    );
    await t.pumpScreen(
      const OtpScreen(challenge: devChallenge),
      overrides: [authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens))],
    );
    await t.pumpAndSettle();

    expect(find.text('111111'), findsOneWidget);
    expect(find.text('نسخ'), findsOneWidget);
    expect(find.text('استخدام هذا الرمز'), findsOneWidget);

    await t.tap(find.text('نسخ'));
    await t.pumpAndSettle();
    expect(copied, '111111');
    expect(find.text('تم النسخ'), findsOneWidget);

    await t.tap(find.text('استخدام هذا الرمز'));
    await t.pump(const Duration(seconds: 1));
    await t.pumpAndSettle();
    expect(tokens.tokens, isNotNull);
    expect(find.text('route:/home'), findsOneWidget);
  });
}

/// ACCOUNT_IS_STAFF (409) after a correct code (#681).
class _Staff extends MockAuthRepository {
  _Staff(super._tokens);

  @override
  Future<bool> verify(String phone, String code) async =>
      throw const ApiError(code: 'ACCOUNT_IS_STAFF', message: 'الرقم مسجّل كموظف، استخدم رقم ثاني للطلب');
}
