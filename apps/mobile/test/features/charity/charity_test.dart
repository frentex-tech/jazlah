import 'package:dio/dio.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/charity/data/charity_repository.dart';
import 'package:jazlah/features/charity/domain/charity.dart';
import 'package:jazlah/features/charity/presentation/charity_providers.dart';
import 'package:jazlah/features/charity/presentation/charity_screens.dart';
import 'package:jazlah/features/loyalty/domain/points.dart';
import 'package:jazlah/features/loyalty/presentation/loyalty_providers.dart';
import 'package:jazlah/features/payment/data/payment_gateway.dart';
import 'package:jazlah/features/payment/data/payment_repository.dart' show MockWallet;
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/wallet/presentation/wallet_providers.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/pump_screen.dart';

const Set<Feature> _on = {Feature.charity};

/// The order picker's list: the cash and the wallet stay out of a contribution.
final Override _methods = paymentMethodsProvider.overrideWith(
  (ref, _) async => const PaymentMethods(
    options: [
      PaymentMethodOption(method: PaymentMethodCode.mada),
      PaymentMethodOption(method: PaymentMethodCode.card),
      PaymentMethodOption(method: PaymentMethodCode.cod),
      PaymentMethodOption(method: PaymentMethodCode.wallet),
    ],
  ),
);

Future<void> _choose(WidgetTester t, [String label = 'بطاقة مدى']) async {
  final f = find.textContaining(label);
  await t.ensureVisible(f);
  await t.pumpAndSettle();
  await t.tap(f);
  await t.pump();
}

/// The mock with a hosted page: contributing waits for payment, then reads as [outcome].
class _HostedRepo extends MockCharityRepository {
  _HostedRepo(this.outcome) : super(delay: Duration.zero);

  final ContributionStatus outcome;
  final keys = <String?>[];
  final methods = <String>[];

  Contribution _as(Contribution c, ContributionStatus status) => Contribution(
    id: c.id,
    sacrifice: c.sacrifice,
    shares: c.shares,
    amountHalalas: c.amountHalalas,
    intention: c.intention,
    onBehalfOf: c.onBehalfOf,
    status: status,
    createdAt: c.createdAt,
  );

  @override
  Future<CharityCheckout> contribute({
    required String sacrificeId,
    required int shares,
    required CharityIntention intention,
    String? onBehalfOf,
    String paymentMethod = PaymentMethodCode.mada,
    String? idempotencyKey,
    String? locale,
  }) async {
    keys.add(idempotencyKey);
    methods.add(paymentMethod);
    final r = await super.contribute(
      sacrificeId: sacrificeId,
      shares: shares,
      intention: intention,
      onBehalfOf: onBehalfOf,
    );
    return (
      contribution: _as(r.contribution, ContributionStatus.pendingPayment),
      action: const PaymentAction(
        paymentId: 'p1',
        method: 'card',
        amount: 120000,
        redirectUrl: 'https://pay.test/p1',
        returnUrl: 'jazlah://pay/return',
      ),
    );
  }

  @override
  Future<Contribution> contribution(String id) async => _as(await super.contribution(id), outcome);
}

/// The API with the wallet flag off: a wallet contribution is 422 PAYMENT_METHOD_NOT_AVAILABLE.
class _WalletOff extends MockCharityRepository {
  _WalletOff() : super(delay: Duration.zero);

  @override
  Future<CharityCheckout> contribute({
    required String sacrificeId,
    required int shares,
    required CharityIntention intention,
    String? onBehalfOf,
    String paymentMethod = PaymentMethodCode.mada,
    String? idempotencyKey,
    String? locale,
  }) async => throw const ApiError(code: PaymentError.methodNotAvailable);
}

class _Gateway implements PaymentGateway {
  final opened = <PaymentAction>[];

  @override
  Future<GatewayResult> startPayment(BuildContext context, PaymentAction action) async {
    opened.add(action);
    return GatewayResult.finished;
  }
}

void main() {
  late MockCharityRepository repo;
  List<dynamic> overrides() {
    repo = MockCharityRepository(now: () => DateTime.utc(2026, 12, 14, 9), delay: Duration.zero);
    return [charityRepositoryProvider.overrideWithValue(repo), _methods];
  }

  group('Services tab', () {
    testWidgets('build 4 «coming soon» while the flag is off', (t) async {
      await t.pumpScreen(const ServicesTab(), overrides: overrides());
      await t.pumpAndSettle();
      expect(find.text('سهم الخير'), findsNothing);
    });

    testWidgets('the Sahm Al-Khair card with the open batch, opening the section', (t) async {
      await t.pumpScreen(const ServicesTab(), overrides: overrides(), flags: _on);
      await t.pumpAndSettle();
      expect(find.text('صدقة جارية · باقي 2 في الدفعة 124'), findsOneWidget);
      await t.tap(find.text('سهم الخير'));
      await t.pumpAndSettle();
      expect(find.text('route:/charity'), findsOneWidget);
    });
  });

  testWidgets('home: the open batch from the API and how it works', (t) async {
    await t.pumpScreen(const CharityScreen(), overrides: overrides(), flags: _on);
    await t.pumpAndSettle();
    expect(find.text('حاشي صدقة · الدفعة 124'), findsOneWidget);
    expect(find.text('5 من 7 أسهم'), findsOneWidget);
    expect(find.text('باقي سهمان'), findsOneWidget);
    expect(find.text('أثركم هذا الشهر'), findsOneWidget);
    for (final (n, label) in [('12', 'ذبيحة'), ('140', 'أسرة'), ('91', 'سهم')]) {
      expect(find.text(n), findsOneWidget);
      expect(find.text(label), findsOneWidget);
    }
    await t.tap(find.text('ساهم بسهم · 1,200.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/choose'), findsOneWidget);
  });

  testWidgets('home: the month figures hide when they cannot be read', (t) async {
    await t.pumpScreen(
      const CharityScreen(),
      overrides: [
        ...overrides(),
        charityStatsProvider.overrideWith((_) => throw const ApiError(code: 'NETWORK')),
      ],
      flags: _on,
    );
    await t.pumpAndSettle();
    expect(find.text('حاشي صدقة · الدفعة 124'), findsOneWidget);
    expect(find.text('أثركم هذا الشهر'), findsNothing);
  });

  testWidgets('home: no open batch', (t) async {
    final o = overrides();
    await repo.contribute(sacrificeId: 's-124', shares: 2, intention: CharityIntention.self);
    await t.pumpScreen(const CharityScreen(), overrides: o, flags: _on);
    await t.pumpAndSettle();
    expect(find.text('لا توجد دفعة مفتوحة الآن'), findsOneWidget);
  });

  test('the share cap: the admin limit when under what is left', () {
    CharitySacrifice batch(int left, int? max) => CharitySacrifice(
      id: 's',
      number: 1,
      animal: CharityAnimal.camel,
      status: SacrificeStatus.open,
      totalShares: 7,
      remainingShares: left,
      maxSharesPerContribution: max,
      priceHalalasPerShare: 1,
      createdAt: DateTime.utc(2026),
    );
    expect(batch(5, 2).shareCap, 2);
    expect(batch(2, 5).shareCap, 2);
    expect(batch(5, null).shareCap, 5);
    expect(batch(5, 0).shareCap, 5, reason: '0 is no limit, not none');
  });

  testWidgets('choose: shares stop at what is left in the batch', (t) async {
    await t.pumpScreen(const CharityChooseScreen(), overrides: overrides(), flags: _on);
    await t.pumpAndSettle();
    expect(find.text('سبع حاشي'), findsOneWidget);
    expect(find.text('التالي · 1,200.00 ر.س'), findsOneWidget);
    await t.tap(find.bySemanticsLabel('سهم أكثر'));
    await t.pump();
    expect(find.text('التالي · 2,400.00 ر.س'), findsOneWidget);
    await t.tap(find.bySemanticsLabel('سهم أكثر'));
    await t.pump();
    expect(find.text('التالي · 2,400.00 ر.س'), findsOneWidget, reason: 'only 2 shares are left');
    await t.tap(find.text('التالي · 2,400.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/intention'), findsOneWidget);
  });

  testWidgets('intention: a name of 2+ letters is needed except for oneself; paying opens done', (t) async {
    final o = overrides();
    final open = (await repo.openSacrifices()).first;
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(open, 1)),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    await _choose(t);
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pump();
    expect(await repo.mine(), hasLength(1), reason: 'no name yet: nothing paid');
    await t.enterText(find.byType(EditableText).first, 'ع');
    await t.pump();
    expect(find.text('الاسم من حرفين على الأقل'), findsOneWidget);
    await t.enterText(find.byType(EditableText).first, 'عبدالله ونورة المطيري');
    await t.pump();
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/done'), findsOneWidget);
    final paid = (await repo.mine()).first;
    expect(paid.onBehalfOf, 'عبدالله ونورة المطيري');
    expect(paid.intention, CharityIntention.onBehalf);
    expect((await repo.openSacrifices()).first.remainingShares, 1);
  });

  testWidgets('intention: for oneself pays without a name', (t) async {
    final o = overrides();
    final open = (await repo.openSacrifices()).first;
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(open, 1)),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    await _choose(t);
    await t.tap(find.text('عن نفسي'));
    await t.pump();
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pumpAndSettle();
    final paid = (await repo.mine()).first;
    expect(paid.intention, CharityIntention.self);
    expect(paid.onBehalfOf, isNull);
  });

  group('wallet', () {
    const on = {Feature.charity, Feature.wallet};
    late MockWallet wallet;
    late _Gateway gateway;

    /// The mock paying from [balance]; [shown] is the balance the screen reads, when it is stale.
    Future<void> pump(WidgetTester t, int balance, {Set<Feature> flags = on, List<int>? shown}) async {
      wallet = MockWallet(balance: balance);
      gateway = _Gateway();
      repo = MockCharityRepository(now: () => DateTime.utc(2026, 12, 14, 9), delay: Duration.zero, wallet: wallet);
      final open = (await repo.openSacrifices()).first;
      final reads = [...?shown];
      await t.pumpScreen(
        CharityIntentionScreen(choice: CharityChoice(open, 1)),
        overrides: [
          charityRepositoryProvider.overrideWithValue(repo),
          _methods,
          paymentGatewayProvider.overrideWithValue(gateway),
          walletBalanceProvider.overrideWith((_) async => reads.isEmpty ? wallet.balance : reads.removeAt(0)),
        ],
        flags: flags,
      );
      await t.pumpAndSettle();
      await t.tap(find.text('عن نفسي'));
      await t.pump();
    }

    testWidgets('a balance that covers it pays the whole contribution with no hosted page', (t) async {
      await pump(t, 200000);
      expect(find.text('رصيد محفظتك 2,000.00 ر.س. تُدفع المساهمة من المحفظة كاملة فقط.'), findsOneWidget);
      await _choose(t, 'محفظة جزلة');
      await t.tap(find.text('ادفع 1,200.00 ر.س'));
      await t.pumpAndSettle();
      expect(find.text('route:/charity/done'), findsOneWidget);
      expect(wallet.balance, 80000);
      expect(gateway.opened, isEmpty);
    });

    testWidgets('a short balance shows the row off and it cannot be chosen', (t) async {
      await pump(t, 5000);
      final row = find.text('محفظة جزلة · الرصيد غير كافٍ');
      expect(row, findsOneWidget);
      await t.ensureVisible(row);
      await t.tap(row);
      await t.pump();
      expect(find.text('اختر طريقة دفع للمتابعة'), findsOneWidget);
      await t.tap(find.text('ادفع 1,200.00 ر.س'));
      await t.pumpAndSettle();
      expect(wallet.balance, 5000);
      expect(find.text('route:/charity/done'), findsNothing);
    });

    testWidgets('with the wallet flag off there is no wallet row, even when the list has one', (t) async {
      await pump(t, 200000, flags: _on);
      expect(find.textContaining('محفظة جزلة'), findsNothing);
      expect(find.textContaining('رصيد محفظتك'), findsNothing);
    });

    testWidgets('WALLET_INSUFFICIENT says so and reads the balance again', (t) async {
      await pump(t, 0, shown: [200000]);
      await _choose(t, 'محفظة جزلة');
      await t.tap(find.text('ادفع 1,200.00 ر.س'));
      await t.pump();
      expect(find.text('رصيد المحفظة لا يكفي لهذه المساهمة. اختر طريقة دفع أخرى.'), findsOneWidget);
      await t.pumpAndSettle(const Duration(seconds: 5));
      expect(find.text('محفظة جزلة · الرصيد غير كافٍ'), findsOneWidget);
      expect(find.text('اختر طريقة دفع للمتابعة'), findsOneWidget);
    });

    testWidgets('a wallet flag turned off meanwhile (422) says so and the row goes', (t) async {
      repo = _WalletOff();
      final open = (await repo.openSacrifices()).first;
      final flags = {Feature.charity, Feature.wallet};
      await t.pumpScreen(
        CharityIntentionScreen(choice: CharityChoice(open, 1)),
        overrides: [
          charityRepositoryProvider.overrideWithValue(repo),
          _methods,
          walletBalanceProvider.overrideWith((_) async => 200000),
        ],
        flags: flags,
      );
      await t.pumpAndSettle();
      await t.tap(find.text('عن نفسي'));
      await t.pump();
      await _choose(t, 'محفظة جزلة');
      flags.remove(Feature.wallet);
      await t.tap(find.text('ادفع 1,200.00 ر.س'));
      await t.pump();
      expect(find.text('الدفع من المحفظة غير متاح الآن. اختر طريقة دفع أخرى.'), findsOneWidget);
      await t.pumpAndSettle(const Duration(seconds: 5));
      expect(find.textContaining('محفظة جزلة'), findsNothing);
      expect(find.text('اختر طريقة دفع للمتابعة'), findsOneWidget);
    });
  });

  testWidgets('intention: a batch that filled meanwhile says so', (t) async {
    final o = overrides();
    final open = (await repo.openSacrifices()).first;
    await repo.contribute(sacrificeId: open.id, shares: 2, intention: CharityIntention.self);
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(open, 1)),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    await _choose(t);
    await t.tap(find.text('عن نفسي'));
    await t.pump();
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pump();
    expect(find.text('اكتملت أسهم هذه الدفعة. اختر من جديد.'), findsOneWidget);
    await t.pumpAndSettle(const Duration(seconds: 5));
  });

  testWidgets('done: the record of the contribution', (t) async {
    final o = overrides();
    final c = await repo.contribute(
      sacrificeId: 's-124',
      shares: 1,
      intention: CharityIntention.onBehalf,
      onBehalfOf: 'عبدالله',
    );
    await t.pumpScreen(
      CharityDoneScreen(contribution: c.contribution),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    expect(find.text('تقبّل الله منك'), findsOneWidget);
    expect(find.text('سُجّل سهمك في حاشي صدقة · الدفعة 124'), findsOneWidget);
    expect(find.text('عبدالله'), findsOneWidget);
    expect(find.text('1,200.00 ر.س'), findsOneWidget);
    await t.tap(find.text('صدقاتي والتوثيق'));
    await t.pumpAndSettle();
    expect(find.text('route:/account/charity'), findsOneWidget);
  });

  testWidgets('my charity: totals, the waiting share and the executed one with its proof', (t) async {
    final o = overrides();
    await repo.contribute(sacrificeId: 's-124', shares: 1, intention: CharityIntention.onBehalf, onBehalfOf: 'محمد');
    await t.pumpScreen(const MyCharityScreen(), overrides: o, flags: _on);
    await t.pumpAndSettle();
    expect(find.text('2,400.00'), findsOneWidget);
    expect(find.text('بانتظار الذبح'), findsOneWidget);
    expect(find.text('بانتظار اكتمال الأسهم · باقي سهم واحد'), findsOneWidget);
    await t.drag(find.byType(Scrollable).first, const Offset(0, -500));
    await t.pumpAndSettle();
    expect(find.text('تم الذبح'), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp('مشاهدة فيديو الذبح')), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp('صورة توثيق الذبح')), findsNothing, reason: 'the photo is the video poster');
    expect(find.text('وُزّعت في حي النسيم، الرياض'), findsOneWidget);
    expect(find.text('استفادت 14 أسرة'), findsOneWidget);
  });

  group('points (loyalty on)', () {
    Override points(int perShare) => pointsProvider.overrideWith(
      (_) async => PointsSummary(
        balance: 0,
        valueHalalas: 0,
        expiringPoints: 0,
        pointsPerRiyal: 1,
        bonuses: {'charity_contribution': perShare},
      ),
    );

    testWidgets('intention: the contribution bonus once, whatever the shares (U-7)', (t) async {
      final o = overrides();
      final open = (await repo.openSacrifices()).first;
      await t.pumpScreen(
        CharityIntentionScreen(choice: CharityChoice(open, 2)),
        overrides: [...o, points(10)],
        flags: {..._on, Feature.loyalty},
      );
      await t.pumpAndSettle();
      expect(find.text('نقاط تكسبها'), findsOneWidget);
      expect(find.text('+10 نقاط'), findsOneWidget, reason: '2 shares still earn the bonus once');
    });

    testWidgets('done: what was earned; nothing with no charity bonus or loyalty off', (t) async {
      final o = overrides();
      final c = (await repo.contribute(sacrificeId: 's-124', shares: 1, intention: CharityIntention.self)).contribution;
      await t.pumpScreen(
        CharityDoneScreen(contribution: c),
        overrides: [...o, points(10)],
        flags: {..._on, Feature.loyalty},
      );
      await t.pumpAndSettle();
      expect(find.text('كسبت 10 نقاط'), findsOneWidget);

      await t.pumpScreen(
        CharityDoneScreen(contribution: c),
        overrides: [...o, points(0)],
        flags: {..._on, Feature.loyalty},
      );
      await t.pumpAndSettle();
      expect(find.textContaining('كسبت'), findsNothing);

      await t.pumpScreen(
        CharityDoneScreen(contribution: c),
        overrides: [...o, points(10)],
        flags: _on,
      );
      await t.pumpAndSettle();
      expect(find.textContaining('كسبت'), findsNothing);
    });
  });

  testWidgets('my charity from a charity_executed notification scrolls to that batch', (t) async {
    final o = overrides();
    for (final name in ['محمد', 'نورة']) {
      await repo.contribute(sacrificeId: 's-124', shares: 1, intention: CharityIntention.onBehalf, onBehalfOf: name);
    }
    await t.pumpScreen(
      const MyCharityScreen(sacrificeId: 's-118'),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    final proof = find.bySemanticsLabel(RegExp('مشاهدة فيديو الذبح'));
    final view = t.getRect(find.byType(Scrollable).first);
    expect(view.contains(t.getRect(proof).center), isTrue, reason: 'the executed batch is scrolled into view');
  });

  testWidgets('my charity: empty', (t) async {
    await t.pumpScreen(
      const MyCharityScreen(),
      overrides: [myContributionsProvider.overrideWith((_) async => const <Contribution>[])],
      flags: _on,
    );
    await t.pumpAndSettle();
    expect(find.text('لا توجد صدقات بعد'), findsOneWidget);
  });

  testWidgets('intention: the order methods without cash or the wallet; pay waits for one', (t) async {
    final repo = _HostedRepo(ContributionStatus.paid);
    final open = (await repo.openSacrifices()).first;
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(open, 1)),
      overrides: [
        charityRepositoryProvider.overrideWithValue(repo),
        paymentGatewayProvider.overrideWithValue(_Gateway()),
        _methods,
      ],
      flags: _on,
    );
    await t.pumpAndSettle();
    await t.tap(find.text('عن نفسي'));
    await t.pump();
    expect(find.textContaining('الدفع عند الاستلام'), findsNothing);
    expect(find.textContaining('محفظة جزلة'), findsNothing);
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pump();
    expect(repo.methods, isEmpty, reason: 'no method yet');
    await _choose(t, 'بطاقة ائتمانية');
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pumpAndSettle();
    expect(repo.methods, ['card']);
  });

  group('hosted payment', () {
    Future<(_HostedRepo, _Gateway)> pay(WidgetTester t, ContributionStatus outcome) async {
      final repo = _HostedRepo(outcome);
      final gateway = _Gateway();
      final open = (await repo.openSacrifices()).first;
      await t.pumpScreen(
        CharityIntentionScreen(choice: CharityChoice(open, 1)),
        overrides: [
          charityRepositoryProvider.overrideWithValue(repo),
          paymentGatewayProvider.overrideWithValue(gateway),
          _methods,
        ],
        flags: _on,
      );
      await t.pumpAndSettle();
      await _choose(t);
      await t.tap(find.text('عن نفسي'));
      await t.pump();
      await t.tap(find.text('ادفع 1,200.00 ر.س'));
      await t.pumpAndSettle();
      return (repo, gateway);
    }

    testWidgets('the page opens, and a paid contribution is done', (t) async {
      final (repo, gateway) = await pay(t, ContributionStatus.paid);
      expect(gateway.opened.single.redirectUrl, 'https://pay.test/p1');
      expect(repo.keys.single, isNotNull);
      expect(find.text('route:/charity/done'), findsOneWidget);
    });

    testWidgets('a failed payment says so and pays again with a new key', (t) async {
      final (repo, _) = await pay(t, ContributionStatus.failed);
      expect(find.text('تعذّر إتمام الدفع، حاول مرة أخرى.'), findsOneWidget);
      await t.pumpAndSettle(const Duration(seconds: 5));
      await t.tap(find.text('ادفع 1,200.00 ر.س'));
      await t.pumpAndSettle();
      expect(repo.keys, hasLength(2));
      expect(repo.keys.first, isNot(repo.keys.last));
      await t.pumpAndSettle(const Duration(seconds: 5));
    });

    testWidgets('still pending after the wait: «صدقاتي» shows how it ends', (t) async {
      await pay(t, ContributionStatus.pendingPayment);
      await t.pump(const Duration(minutes: 2));
      await t.pumpAndSettle();
      expect(find.text('route:/account/charity'), findsOneWidget);
    });
  });

  group('the API (#497)', () {
    JazlaApi client(FakeHttp http) =>
        JazlaApi(dio: Dio(BaseOptions(baseUrl: 'https://api.test'))..httpClientAdapter = http);
    Map<String, Object?> sacrificeJson({String status = 'open'}) => {
      'id': 's1',
      'number': 12,
      'animal': 'cow',
      'status': status,
      'totalShares': 7,
      'remainingShares': 3,
      'maxSharesPerContribution': 7,
      'priceHalalasPerShare': 120000,
      'executedAt': status == 'executed' ? '2026-12-12T08:00:00Z' : null,
      'slaughteredAt': status == 'executed' ? '2026-12-11' : null,
      'distributionArea': status == 'executed' ? {'ar': 'حي النسيم', 'en': 'Al Naseem'} : null,
      'familiesServed': status == 'executed' ? 14 : null,
      'proof': [
        if (status == 'executed') ...[
          {'kind': 'video', 'url': 'https://cdn.test/p.mp4'},
          {'kind': 'photo', 'url': 'https://cdn.test/p.jpg'},
        ],
      ],
      'createdAt': '2026-12-10T09:00:00Z',
    };
    Map<String, Object?> contributionJson({String status = 'pending_payment', String sacrifice = 'open'}) => {
      'id': 'k1',
      'sacrifice': sacrificeJson(status: sacrifice),
      'shares': 2,
      'amountHalalas': 240000,
      'intention': 'on_behalf',
      'onBehalfOf': 'والدي رحمه الله',
      'status': status,
      'paidAt': null,
      'expiresAt': '2026-12-18T09:20:00Z',
      'createdAt': '2026-12-18T09:00:00Z',
    };

    test('an executed batch: the slaughter day, where and how many families; the per-contribution cap', () async {
      final http = FakeHttp((_) => contributionJson(status: 'paid', sacrifice: 'executed'));
      final s = (await ApiCharityRepository(client(http)).contribution('k1')).sacrifice;
      expect(s.slaughteredOn, '2026-12-11');
      expect(s.distributionArea!.of('ar'), 'حي النسيم');
      expect(s.familiesServed, 14);
      expect(s.maxSharesPerContribution, 7);
      expect(s.shareCap, 3, reason: 'under the cap of 7, what is left');
    });

    test("this month's figures (#553)", () async {
      final http = FakeHttp(
        (r) => r.path == '/v1/public/charity/stats'
            ? {'month': '2026-12', 'sharesCount': 1240, 'sacrificesExecuted': 86, 'familiesServed': 930}
            : notImplemented('test'),
      );
      expect(await ApiCharityRepository(client(http)).stats(), (
        shares: 1240,
        sacrificesExecuted: 86,
        familiesServed: 930,
      ));
    });

    test('open batches, contributing with its key, and the contributions', () async {
      final http = FakeHttp(
        (r) => switch ((r.method, r.path)) {
          ('GET', '/v1/public/charity/sacrifices') => {
            'items': [sacrificeJson()],
            'nextCursor': null,
          },
          ('POST', '/v1/customer/charity/contributions') => HttpAnswer(201, {
            'contribution': contributionJson(),
            'payment': paymentJson('p1', method: 'card', amount: 240000),
          }),
          ('GET', '/v1/customer/charity/contributions/k1') => contributionJson(status: 'paid'),
          ('GET', '/v1/customer/charity/contributions') => {
            'items': [contributionJson(status: 'paid', sacrifice: 'executed')],
            'nextCursor': null,
          },
          _ => null,
        },
      );
      final repo = ApiCharityRepository(client(http));

      final s = (await repo.openSacrifices()).single;
      expect(http.requests.single.queryParameters['status'], 'open');
      expect((s.number, s.animal, s.takenShares, s.priceHalalasPerShare), (12, CharityAnimal.cow, 4, 120000));

      final r = await repo.contribute(
        sacrificeId: 's1',
        shares: 2,
        intention: CharityIntention.onBehalf,
        onBehalfOf: ' والدي رحمه الله ',
        paymentMethod: 'card',
        idempotencyKey: 'key-1',
        locale: 'ar',
      );
      final post = http.to('/v1/customer/charity/contributions').single;
      expect(post.headers['Idempotency-Key'], 'key-1');
      expect(jsonBody(post), {
        'sacrificeId': 's1',
        'shares': 2,
        'intention': 'on_behalf',
        'onBehalfOf': 'والدي رحمه الله',
        'paymentMethod': 'card',
        'locale': 'ar',
      });
      expect(r.contribution.status, ContributionStatus.pendingPayment);
      expect(r.action?.redirectUrl, 'https://pay.fake.test/hosted/p1');

      expect((await repo.contribution('k1')).status, ContributionStatus.paid);

      final mine = (await repo.mine()).single;
      expect(mine.sacrifice.status, SacrificeStatus.executed);
      expect([for (final p in mine.sacrifice.proof) p.isVideo], [true, false]);
    });

    test('a full batch is CHARITY_SHARES_UNAVAILABLE', () async {
      final repo = ApiCharityRepository(
        client(FakeHttp((_) => apiError(409, 'CHARITY_SHARES_UNAVAILABLE'))),
      );
      await expectLater(
        repo.contribute(sacrificeId: 's1', shares: 1, intention: CharityIntention.self),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', 'CHARITY_SHARES_UNAVAILABLE')),
      );
    });
  });

  test('the mock refuses more shares than the batch has left', () async {
    final r = MockCharityRepository(delay: Duration.zero);
    await expectLater(
      r.contribute(sacrificeId: 's-124', shares: 3, intention: CharityIntention.self),
      throwsA(isA<ApiError>().having((e) => e.code, 'code', 'CHARITY_SHARES_UNAVAILABLE')),
    );
  });
}
