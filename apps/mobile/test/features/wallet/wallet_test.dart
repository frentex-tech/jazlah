import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';
import 'package:jazlah/features/wallet/presentation/wallet_screen.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/pump_screen.dart';

Map<String, Object?> tx(String id, String kind, int amount, {String? orderId, String? note}) => {
  'id': id,
  'kind': kind,
  'amountHalalas': amount,
  'balanceAfterHalalas': 5000,
  'orderId': orderId,
  'note': note,
  'createdAt': '2026-12-01T09:00:00.000Z',
};

FakeHttp walletApi({Object? balance, Object? Function(String? cursor)? page}) => FakeHttp((r) {
  if (r.path == '/v1/customer/wallet') return balance ?? {'balanceHalalas': 5000};
  if (r.path == '/v1/customer/wallet/transactions') {
    return page?.call(r.queryParameters['cursor'] as String?) ?? {'items': <Object>[], 'nextCursor': null};
  }
  return notImplemented('test');
});

void main() {
  testWidgets('balance, the history with its reasons, and an order movement opens the order', (tester) async {
    await tester.pumpScreen(
      const WalletScreen(),
      overrides: [
        apiOn(
          walletApi(
            page: (_) => {
              'items': [
                tx('1', 'order_refund', 33800, orderId: 'o-1'),
                tx('2', 'admin_credit', 2000, note: 'تعويض عن تأخير'),
                tx('3', 'order_payment', -1500, orderId: 'o-2'),
              ],
              'nextCursor': null,
            },
          ),
        ),
      ],
    );
    await tester.pumpAndSettle();
    expect(find.text('محفظتي'), findsOneWidget);
    expect(find.text('50.00 ر.س'), findsOneWidget);
    expect(find.text('استرداد طلب'), findsOneWidget);
    expect(find.text('+ 338.00 ر.س'), findsOneWidget);
    expect(find.text('إضافة من جزلة'), findsOneWidget);
    expect(find.text('تعويض عن تأخير'), findsOneWidget);
    expect(find.text('− 15.00 ر.س'), findsOneWidget);
    expect(find.text('عرض الطلب'), findsNWidgets(2));
    await tester.tap(find.text('استرداد طلب'));
    await tester.pumpAndSettle();
    expect(find.text('route:/orders/o-1'), findsOneWidget);
  });

  testWidgets('a Sahm Al-Khair contribution paid from the wallet has its own label and no order link', (tester) async {
    await tester.pumpScreen(
      const WalletScreen(),
      overrides: [
        apiOn(
          walletApi(
            page: (_) => {
              'items': [tx('1', 'charity_payment', -120000)],
              'nextCursor': null,
            },
          ),
        ),
      ],
    );
    await tester.pumpAndSettle();
    expect(find.text('سهم الخير'), findsOneWidget);
    expect(find.text('− 1,200.00 ر.س'), findsOneWidget);
    expect(find.text('عرض الطلب'), findsNothing);
  });

  testWidgets('pages with the cursor', (tester) async {
    await tester.pumpScreen(
      const WalletScreen(),
      overrides: [
        apiOn(
          walletApi(
            page: (c) => c != 'next'
                ? {
                    'items': [tx('1', 'admin_credit', 100)],
                    'nextCursor': 'next',
                  }
                : {
                    'items': [tx('2', 'admin_debit', -100)],
                    'nextCursor': null,
                  },
          ),
        ),
      ],
    );
    await tester.pumpAndSettle();
    expect(find.text('خصم من جزلة'), findsNothing);
    await tester.tap(find.text('عرض المزيد'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pumpAndSettle();
    expect(find.text('خصم من جزلة'), findsOneWidget);
    expect(find.text('عرض المزيد'), findsNothing);
  });

  testWidgets('empty history', (tester) async {
    await tester.pumpScreen(const WalletScreen(), overrides: [apiOn(walletApi())]);
    await tester.pumpAndSettle();
    expect(find.text('لا توجد حركات بعد'), findsOneWidget);
  });

  testWidgets('an error offers a retry', (tester) async {
    var fail = true;
    await tester.pumpScreen(
      const WalletScreen(),
      overrides: [
        apiOn(
          FakeHttp(
            (r) => fail
                ? apiError(500, 'INTERNAL')
                : r.path == '/v1/customer/wallet'
                ? {'balanceHalalas': 0}
                : {'items': <Object>[], 'nextCursor': null},
          ),
        ),
      ],
    );
    await tester.pumpAndSettle();
    expect(find.text('تعذّر تحميل المحفظة'), findsWidgets);
    fail = false;
    await tester.tap(find.text('إعادة المحاولة').first);
    await tester.pumpAndSettle();
    expect(find.text('0.00 ر.س'), findsOneWidget);
  });

  group('account menu', () {
    const profile = CustomerProfile(
      phone: '+966512345678',
      fullName: 'عبدالرحمن',
      email: null,
      preferredLanguage: 'ar',
      marketingConsent: false,
    );

    testWidgets('no wallet row while the flag is off (build 4)', (tester) async {
      await tester.pumpScreen(
        const AccountScreen(),
        overrides: [
          sessionProvider.overrideWith(_SignedIn.new),
          profileProvider.overrideWith((_) async => profile),
        ],
      );
      await tester.pumpAndSettle();
      expect(find.text('المحفظة'), findsNothing);
    });

    testWidgets('the wallet row with the balance when the flag is on', (tester) async {
      await tester.pumpScreen(
        const AccountScreen(),
        overrides: [
          sessionProvider.overrideWith(_SignedIn.new),
          profileProvider.overrideWith((_) async => profile),
          apiOn(walletApi()),
        ],
        flags: {Feature.wallet},
      );
      await tester.pumpAndSettle();
      // The row appears with the flags; its balance is read on the next frames.
      await tester.pump(const Duration(milliseconds: 100));
      await tester.pumpAndSettle();
      expect(find.text('المحفظة'), findsOneWidget);
      expect(find.text('50.00 ر.س'), findsOneWidget);
      await tester.tap(find.text('المحفظة'));
      await tester.pumpAndSettle();
      expect(find.text('route:/account/wallet'), findsOneWidget);
    });
  });
}

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}
