import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_screen.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';
import 'package:jazlah/features/payment/data/payment_gateway.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

// The seeded request: Ex A (2 × نعيمي + delivery 2,500 = 302,500, deposit 90,750, balance 211,750), `quoted`.
const _id = 'oc-1042';

void main() {
  Future<ProviderContainer> pump(
    WidgetTester tester,
    MockOccasionsRepository repo, {
    Set<Feature> flags = const {},
    PaymentGateway? gateway,
  }) async {
    final c = await tester.pumpScreen(
      const OccasionDetailScreen(id: _id),
      overrides: [
        occasionsRepositoryProvider.overrideWithValue(repo),
        if (gateway != null) paymentGatewayProvider.overrideWithValue(gateway),
      ],
      flags: flags,
    );
    // Tall enough that the whole list is built (no scrolling in the test).
    tester.view.physicalSize = const Size(390, 3000);
    await tester.pumpAndSettle();
    return c;
  }

  /// Past the whole poll after the hosted page (30 reads, 2 s apart).
  Future<void> pollOut(WidgetTester tester) async {
    for (var i = 0; i < 32; i++) {
      await tester.pump(OccasionDetailScreen.pollEvery);
    }
    await tester.pumpAndSettle();
  }

  const payDeposit = 'ادفع العربون 907.50 ر.س';
  const payFull = 'ادفع المبلغ كاملًا 3,025.00 ر.س';
  bool enabled(WidgetTester tester, String label) =>
      tester.widget<JButton>(find.widgetWithText(JButton, label)).onPressed != null;

  Future<void> tapText(WidgetTester tester, String text) async {
    await tester.tap(find.text(text));
    await tester.pumpAndSettle();
  }

  testWidgets('quoted → accept → pay the deposit → balance due with COD → choose COD → scheduled', (tester) async {
    await pump(tester, MockOccasionsRepository(delay: Duration.zero));

    expect(find.text('أُرسل العرض'), findsOneWidget);
    expect(find.text('قبول العرض'), findsOneWidget);
    expect(find.text('طلب تعديل'), findsOneWidget);
    expect(find.textContaining('ادفع العربون'), findsNothing); // not allowed before accepting

    await tapText(tester, 'قبول العرض');
    expect(find.text('قُبل العرض'), findsWidgets);
    expect(find.text('قبول العرض'), findsNothing);
    expect(find.text('ادفع العربون 907.50 ر.س'), findsOneWidget);
    expect(find.text('ادفع المبلغ كاملًا 3,025.00 ر.س'), findsOneWidget);

    await tapText(tester, 'ادفع العربون 907.50 ر.س');
    expect(find.text('دُفع العربون'), findsWidgets);
    expect(find.text('مدفوع'), findsOneWidget);
    expect(find.text('مستحق الآن'), findsOneWidget);
    expect(find.textContaining('ادفع المتبقي قبل'), findsOneWidget);
    expect(find.text('ادفع المتبقي 2,117.50 ر.س'), findsOneWidget);
    expect(find.text('الدفع عند الاستلام للمتبقي'), findsOneWidget);
    expect(find.text('تتبّع الطلب'), findsOneWidget);
    // Buttons only from allowedActions: nothing of the earlier steps.
    expect(find.text('قبول العرض'), findsNothing);
    expect(find.text('طلب تعديل'), findsNothing);
    expect(find.textContaining('ادفع العربون'), findsNothing);

    await tapText(tester, 'الدفع عند الاستلام للمتبقي');
    expect(find.text('مؤكد'), findsOneWidget);
    expect(find.text('عند الاستلام'), findsOneWidget);
    expect(find.textContaining('ادفع المتبقي'), findsNothing);
    expect(find.text('الدفع عند الاستلام للمتبقي'), findsNothing);

    await tapText(tester, 'تتبّع الطلب');
    expect(find.text('route:/orders/o-$_id'), findsOneWidget);
  });

  testWidgets('the vat row is its label, not added to the total', (tester) async {
    await pump(tester, MockOccasionsRepository(delay: Duration.zero));

    expect(find.text('2 × خروف نعيمي'), findsWidgets);
    expect(find.text('3,000.00 ر.س'), findsOneWidget);
    expect(find.text('25.00 ر.س'), findsOneWidget);
    expect(find.text('شامل ضريبة القيمة المضافة 15%'), findsOneWidget);
    expect(find.text('394.57 ر.س'), findsNothing);
    expect(find.text('3,025.00 ر.س'), findsOneWidget);
    expect(find.text('3,419.57 ر.س'), findsNothing);
  });

  testWidgets('an expired quote: banner, no accept; a new quote → the awaiting state', (tester) async {
    var now = DateTime.utc(2026, 12, 23, 9);
    final repo = MockOccasionsRepository(delay: Duration.zero, now: () => now);
    now = now.add(const Duration(hours: 49));
    await pump(tester, repo);

    expect(find.text('انتهى العرض'), findsWidgets);
    expect(find.text('انتهت صلاحية العرض'), findsOneWidget);
    expect(find.text('العرض لم يعد ساريًا'), findsOneWidget);
    expect(find.text('قبول العرض'), findsNothing);

    await tapText(tester, 'اطلب عرضًا جديدًا');
    expect(find.text('وش تبينا نعدّل؟'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'نبيها 3 بدل 2');
    await tester.pump();
    await tapText(tester, 'إرسال طلب التعديل');

    expect(find.text('بانتظار عرض السعر'), findsOneWidget);
    expect(find.text('بانتظار التسعير'), findsOneWidget);
    expect(find.text('يراجع فريقنا طلب التعديل.'), findsOneWidget);
    expect(find.text('نبيها 3 بدل 2'), findsOneWidget);
    expect(find.text('اطلب عرضًا جديدًا'), findsNothing);
    expect(find.text('إلغاء الطلب'), findsOneWidget);
  });

  testWidgets('cancel after the deposit shows the 907.50 refund and ends cancelled', (tester) async {
    final repo = MockOccasionsRepository(delay: Duration.zero);
    await repo.acceptQuote(_id);
    await repo.pay(_id, part: OccasionPaymentPartKind.deposit);
    await pump(tester, repo, flags: {Feature.wallet});

    await tapText(tester, 'إلغاء الطلب');
    expect(find.text('يُسترد لك 907.50 ر.س'), findsOneWidget);
    expect(find.text('إلى المحفظة'), findsOneWidget);
    await tapText(tester, 'إلى المحفظة');
    await tapText(tester, 'نعم، ألغِ الطلب');

    expect(find.text('ملغي'), findsOneWidget);
    expect(find.text('مسترد'), findsWidgets);
    expect(find.text('إلغاء الطلب'), findsNothing);
    // Who cancelled, and the refund row with its status.
    expect(find.text('ألغيت هذا الطلب'), findsOneWidget);
    expect(find.text('المبالغ المستردة'), findsOneWidget);
    expect(find.text('907.50 ر.س · تم الاسترداد'), findsOneWidget);
  });

  testWidgets('cancel with the balance in cash: the balance reads «ملغي» like the request (OCC-F5)', (tester) async {
    final repo = MockOccasionsRepository(delay: Duration.zero);
    await repo.acceptQuote(_id);
    await repo.pay(_id, part: OccasionPaymentPartKind.deposit);
    await repo.balanceCod(_id);
    await pump(tester, repo);
    expect(find.text('عند الاستلام'), findsOneWidget);

    await tapText(tester, 'إلغاء الطلب');
    await tapText(tester, 'نعم، ألغِ الطلب');

    expect(find.text('عند الاستلام'), findsNothing);
    final voided = find.text('ملغي');
    expect(voided, findsNWidgets(2)); // the request badge and the balance badge
    for (final e in voided.evaluate()) {
      expect(e.findAncestorWidgetOfExactType<JBadge>()?.type, JBadgeType.danger);
    }
  });

  testWidgets('redirect: the gateway opens the deposit session; the part shows pending, only its pay stays on', (
    tester,
  ) async {
    final repo = _PayRepo(redirectPayments: true);
    await repo.acceptQuote(_id);
    final gateway = _Gateway();
    await pump(tester, repo, gateway: gateway);

    await tester.tap(find.text(payDeposit));
    await pollOut(tester);
    expect(gateway.opened.single.amount, 90750);
    expect(repo.locales, ['ar']);
    expect(find.text('قيد الدفع'), findsOneWidget);
    expect(enabled(tester, payDeposit), isTrue);
    expect(enabled(tester, payFull), isFalse);
  });

  testWidgets('redirect: the poll ends once the part is paid', (tester) async {
    final repo = _PayRepo(redirectPayments: true);
    await repo.acceptQuote(_id);
    await pump(tester, repo, gateway: _Gateway(onOpen: () => repo.settleAfterReads = 2));

    await tester.tap(find.text(payDeposit));
    await tester.pump();
    await tester.pump(OccasionDetailScreen.pollEvery);
    await tester.pump(OccasionDetailScreen.pollEvery);
    await tester.pumpAndSettle(); // no timer left: the poll stopped
    expect(repo.settleAfterReads, isNull);
    expect(find.text('دُفع العربون'), findsWidgets);
    expect(find.text('مدفوع'), findsOneWidget);
  });

  testWidgets('redirect closed without paying: the button is back at once and the retry gets a new key (#959)', (
    tester,
  ) async {
    final repo = _PayRepo(redirectPayments: true);
    await repo.acceptQuote(_id);
    final gateway = _Gateway(result: GatewayResult.cancelled);
    await pump(tester, repo, gateway: gateway);

    await tester.tap(find.text(payDeposit));
    await tester.pumpAndSettle(); // one read, no minute of polling: no timer is left
    expect(find.text('قيد الدفع'), findsOneWidget);
    expect(tester.widget<JButton>(find.widgetWithText(JButton, payDeposit)).loading, isFalse);
    expect(enabled(tester, payDeposit), isTrue);

    await tester.tap(find.text(payDeposit));
    await tester.pumpAndSettle();
    expect(gateway.opened, hasLength(2));
    expect(repo.keys, hasLength(2));
    expect(repo.keys.last, isNot(repo.keys.first));
  });

  testWidgets('back in the app re-reads the request (#959)', (tester) async {
    final repo = _PayRepo(redirectPayments: true);
    await repo.acceptQuote(_id);
    await pump(tester, repo, gateway: _Gateway(result: GatewayResult.cancelled));
    await tester.tap(find.text(payDeposit));
    await tester.pumpAndSettle();
    expect(find.text('قيد الدفع'), findsOneWidget);

    repo.settle(_id); // paid in the bank's app meanwhile
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pumpAndSettle();
    expect(find.text('مدفوع'), findsOneWidget);
  });

  testWidgets('no «سجل الطلب» section on the request (#959)', (tester) async {
    final repo = _PayRepo();
    await repo.acceptQuote(_id);
    await pump(tester, repo);
    expect(find.text('سجل الطلب'), findsNothing);
    expect(find.byType(JStatusTimeline), findsNothing);
  });

  testWidgets('a network error on pay: the retry sends the same key', (tester) async {
    final repo = _PayRepo(failFirst: true);
    await repo.acceptQuote(_id);
    await pump(tester, repo);

    await tapText(tester, payDeposit);
    await tester.pump(const Duration(seconds: 4)); // the toast goes
    await tester.pumpAndSettle();
    await tapText(tester, payDeposit);
    expect(repo.keys, hasLength(2));
    expect(repo.keys.last, repo.keys.first);
    expect(find.text('دُفع العربون'), findsWidgets);
  });

  testWidgets('cancel before any payment says nothing is refunded and offers no refund choice', (tester) async {
    await pump(tester, MockOccasionsRepository(delay: Duration.zero), flags: {Feature.wallet});

    await tapText(tester, 'إلغاء الطلب');
    expect(find.text('لا يوجد مبلغ للاسترداد'), findsOneWidget);
    expect(find.text('إلى المحفظة'), findsNothing);
    await tapText(tester, 'تراجع');
    expect(find.text('أُرسل العرض'), findsOneWidget);
  });

  testWidgets('OCCASION_QUOTE_EXPIRED: the toast, then the detail is read again', (tester) async {
    final repo = _ExpiredOnAccept();
    await pump(tester, repo);
    final reads = repo.reads;

    await tapText(tester, 'قبول العرض');
    expect(find.text('انتهت صلاحية العرض، اطلب عرضًا جديدًا.'), findsOneWidget);
    expect(repo.reads, greaterThan(reads));
  });

  testWidgets('a double tap on accept calls once', (tester) async {
    final repo = _CountingAccept();
    await pump(tester, repo);

    await tester.tap(find.text('قبول العرض'));
    await tester.tap(find.text('قبول العرض'));
    await tester.pump(const Duration(seconds: 1)); // the mock's delay, then the re-read
    await tester.pumpAndSettle();
    expect(repo.accepts, 1);
    expect(find.text('قُبل العرض'), findsWidgets);
  });

  testWidgets('nothing overflows at text scale 1.3 after the deposit', (tester) async {
    tester.platformDispatcher.textScaleFactorTestValue = 1.3;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    final repo = MockOccasionsRepository(delay: Duration.zero);
    await repo.acceptQuote(_id);
    await repo.pay(_id, part: OccasionPaymentPartKind.deposit);
    await pump(tester, repo);

    expect(tester.takeException(), isNull);
    expect(find.text('ادفع المتبقي 2,117.50 ر.س'), findsOneWidget);
  });

  testWidgets('the change sheet fits at 375 × 667 with the keyboard up', (tester) async {
    await pump(tester, MockOccasionsRepository(delay: Duration.zero));
    await tapText(tester, 'طلب تعديل');
    tester.view
      ..physicalSize = const Size(375, 667)
      ..viewInsets = const FakeViewPadding(bottom: 260);
    addTearDown(tester.view.resetViewInsets);
    await tester.pumpAndSettle();

    expect(find.text('وش تبينا نعدّل؟'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  // The real fonts: the test font's glyphs are wider than Readex Pro, so widths mean nothing without them.
  setUpAll(loadGoldenFonts);

  for (final (locale, prefix) in [('ar', 'ساري حتى'), ('en', 'Valid until')]) {
    testWidgets('P5U3-2: at 375 pt the validity badge shows the whole date and time ($locale)', (tester) async {
      await tester.pumpScreen(
        const OccasionDetailScreen(id: _id),
        overrides: [occasionsRepositoryProvider.overrideWithValue(MockOccasionsRepository(delay: Duration.zero))],
        prefs: {'locale': locale, 'onboardingSeen': true},
      );
      tester.view.physicalSize = const Size(375, 3000);
      await tester.pumpAndSettle();

      expect(tester.takeException(), isNull);
      final badge = find.descendant(of: find.byType(JBadge), matching: find.textContaining(prefix));
      expect(badge, findsOneWidget);
      expect(tester.widget<Text>(badge).data, contains(' · ')); // date · time
      expect(tester.renderObject<RenderParagraph>(badge).didExceedMaxLines, isFalse);
    });
  }
}

class _ExpiredOnAccept extends MockOccasionsRepository {
  _ExpiredOnAccept() : super(delay: Duration.zero);

  int reads = 0;

  @override
  Future<OccasionDetail> detail(String id) {
    reads++;
    return super.detail(id);
  }

  @override
  Future<OccasionDetail> acceptQuote(String id) async => throw const ApiError(code: 'OCCASION_QUOTE_EXPIRED');
}

class _CountingAccept extends MockOccasionsRepository {
  _CountingAccept() : super(delay: const Duration(milliseconds: 100));

  int accepts = 0;

  @override
  Future<OccasionDetail> acceptQuote(String id) {
    accepts++;
    return super.acceptQuote(id);
  }
}

class _PayRepo extends MockOccasionsRepository {
  _PayRepo({super.redirectPayments, this.failFirst = false}) : super(delay: Duration.zero);

  /// The first pay call fails as if offline.
  final bool failFirst;
  final keys = <String?>[];
  final locales = <String?>[];

  /// The provider settles the open attempt (paid) at this many detail reads from now.
  int? settleAfterReads;

  @override
  Future<OccasionPayResult> pay(
    String id, {
    required OccasionPaymentPartKind part,
    String method = PaymentMethodCode.mada,
    String? idempotencyKey,
    String? locale,
    String channel = 'app',
  }) async {
    keys.add(idempotencyKey);
    locales.add(locale);
    if (failFirst && keys.length == 1) throw const ApiError(code: ApiError.network);
    return super.pay(id, part: part, method: method, idempotencyKey: idempotencyKey, locale: locale);
  }

  @override
  Future<OccasionDetail> detail(String id) {
    if (settleAfterReads case final n?) {
      if (n <= 1) {
        settleAfterReads = null;
        settle(id);
      } else {
        settleAfterReads = n - 1;
      }
    }
    return super.detail(id);
  }
}

class _Gateway implements PaymentGateway {
  _Gateway({this.result = GatewayResult.finished, this.onOpen});

  final GatewayResult result;
  final VoidCallback? onOpen;
  final opened = <PaymentAction>[];

  @override
  Future<GatewayResult> startPayment(BuildContext context, PaymentAction action) async {
    opened.add(action);
    onOpen?.call();
    return result;
  }
}
