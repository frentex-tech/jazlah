import 'package:jazla_api/jazla_api.dart' as api;
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/charity/domain/charity.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart' show paymentActionFrom, paymentMethodFrom;
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/payment/data/payment_repository.dart' show MockWallet;
import 'package:jazlah/features/payment/domain/payment_method.dart';

/// A new contribution and its payment step: the hosted page to open, or null when nothing is paid online.
typedef CharityCheckout = ({Contribution contribution, PaymentAction? action});

/// The customer side of Sahm Al-Khair (CHR-API, #497): the API's in real builds, in memory with `USE_MOCKS` and
/// in tests. Its entry points stay behind `charity`.
abstract interface class CharityRepository {
  /// GET /v1/public/charity/sacrifices?status=open.
  Future<List<CharitySacrifice>> openSacrifices();

  /// POST /v1/customer/charity/contributions, paid with [paymentMethod] on the hosted page. Throws CHARITY_SHARES_UNAVAILABLE
  /// when the batch filled meanwhile. Retrying with the same [idempotencyKey] contributes once.
  Future<CharityCheckout> contribute({
    required String sacrificeId,
    required int shares,
    required CharityIntention intention,
    String? onBehalfOf,
    String paymentMethod = PaymentMethodCode.mada,
    String? idempotencyKey,
    String? locale,
  });

  /// GET /v1/customer/charity/contributions/{id}: where its payment is after the hosted page.
  Future<Contribution> contribution(String id);

  /// GET /v1/customer/charity/contributions, newest first.
  Future<List<Contribution>> mine();

  /// GET /v1/public/charity/stats: this month's figures.
  Future<CharityStats> stats();
}

class ApiCharityRepository implements CharityRepository {
  ApiCharityRepository(api.JazlaApi client)
    : _public = client.getPublicCharityApi(),
      _customer = client.getCustomerCharityApi();

  final api.PublicCharityApi _public;
  final api.CustomerCharityApi _customer;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  /// Every page of a cursor list; a repeated cursor or more than 10 pages stops, so a bad answer can't page forever.
  // shortcut: read up front (few batches and contributions); page on scroll if these lists grow long.
  Future<List<T>> _all<T, P>(
    Future<P> Function(String? cursor) page,
    List<T> Function(P) items,
    String? Function(P) next,
  ) async {
    final all = <T>[];
    String? cursor;
    for (var i = 0; i < 10; i++) {
      final p = await page(cursor);
      all.addAll(items(p));
      final n = next(p);
      if (n == null || n == cursor) break;
      cursor = n;
    }
    return all;
  }

  @override
  Future<CharityStats> stats() => _call(() async {
    final s = (await _public.publicGetCharityStats()).data!;
    return (shares: s.sharesCount, sacrificesExecuted: s.sacrificesExecuted, familiesServed: s.familiesServed);
  });

  @override
  Future<List<CharitySacrifice>> openSacrifices() => _call(
    () => _all(
      (c) async => (await _public.publicListCharitySacrifices(status: SacrificeStatus.open.code, cursor: c)).data!,
      (p) => p.items.map(sacrificeFrom).toList(),
      (p) => p.nextCursor,
    ),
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
  }) => _call(() async {
    final res = (await _customer.customerCreateCharityContribution(
      idempotencyKey: idempotencyKey ?? newIdempotencyKey(),
      createCharityContributionDto: api.CreateCharityContributionDto(
        sacrificeId: sacrificeId,
        shares: shares,
        intention: intention == CharityIntention.self ? api.CharityIntention.self : api.CharityIntention.onBehalf,
        onBehalfOf: intention == CharityIntention.self ? null : onBehalfOf?.trim(),
        paymentMethod: paymentMethodFrom(paymentMethod),
        locale: switch (locale) {
          'en' => api.CreateCharityContributionDtoLocaleEnum.en,
          'ar' => api.CreateCharityContributionDtoLocaleEnum.ar,
          _ => null,
        },
      ),
    )).data!;
    return (contribution: contributionFrom(res.contribution), action: paymentActionFrom(res.payment));
  });

  @override
  Future<Contribution> contribution(String id) =>
      _call(() async => contributionFrom((await _customer.customerGetCharityContribution(id: id)).data!));

  @override
  Future<List<Contribution>> mine() => _call(
    () => _all(
      (c) async => (await _customer.customerListCharityContributions(cursor: c)).data!,
      (p) => p.items.map(contributionFrom).toList(),
      (p) => p.nextCursor,
    ),
  );
}

CharitySacrifice sacrificeFrom(api.CharitySacrificeResponseDto s) => CharitySacrifice(
  id: s.id,
  number: s.number,
  animal: CharityAnimal.values.firstWhere((a) => a.code == s.animal.value, orElse: () => CharityAnimal.camel),
  // An unknown status takes no shares.
  status: SacrificeStatus.values.firstWhere((x) => x.code == s.status.value, orElse: () => SacrificeStatus.full),
  totalShares: s.totalShares,
  remainingShares: s.remainingShares,
  priceHalalasPerShare: s.priceHalalasPerShare,
  createdAt: s.createdAt.toUtc(),
  maxSharesPerContribution: s.maxSharesPerContribution,
  executedAt: s.executedAt?.toUtc(),
  slaughteredOn: s.slaughteredAt,
  distributionArea: switch (s.distributionArea) {
    final a? => LocalizedText(a.ar, a.en),
    null => null,
  },
  familiesServed: s.familiesServed,
  proof: [
    for (final p in s.proof) CharityProof(isVideo: p.kind == api.CharityProofResponseDtoKindEnum.video, url: p.url),
  ],
);

Contribution contributionFrom(api.CharityContributionResponseDto c) => Contribution(
  id: c.id,
  sacrifice: sacrificeFrom(c.sacrifice),
  shares: c.shares,
  amountHalalas: c.amountHalalas,
  intention: c.intention == api.CharityIntention.self ? CharityIntention.self : CharityIntention.onBehalf,
  onBehalfOf: c.onBehalfOf,
  // An unknown status is not taken as paid.
  status: ContributionStatus.values.firstWhere(
    (x) => x.code == c.status.value,
    orElse: () => ContributionStatus.pendingPayment,
  ),
  createdAt: c.createdAt.toUtc(),
  paidAt: c.paidAt?.toUtc(),
);

/// Sahm Al-Khair in memory (USE_MOCKS and tests), with the API's defaults: a camel of 7 shares at 1,200 SAR
/// (batch 124, 5 taken) and an executed batch 118 the customer had a share in. Payment always succeeds; the
/// wallet pays only when [wallet] covers the whole contribution.
class MockCharityRepository implements CharityRepository {
  MockCharityRepository({DateTime Function()? now, this.delay = const Duration(milliseconds: 400), this.wallet})
    : now = now ?? DateTime.now;

  final DateTime Function() now;
  final Duration delay;
  final MockWallet? wallet;

  late CharitySacrifice _open = CharitySacrifice(
    id: 's-124',
    number: 124,
    animal: CharityAnimal.camel,
    status: SacrificeStatus.open,
    totalShares: 7,
    remainingShares: 2,
    priceHalalasPerShare: 120000,
    createdAt: now().toUtc().subtract(const Duration(days: 2)),
  );

  late final CharitySacrifice _executed = CharitySacrifice(
    id: 's-118',
    number: 118,
    animal: CharityAnimal.camel,
    status: SacrificeStatus.executed,
    totalShares: 7,
    remainingShares: 0,
    priceHalalasPerShare: 120000,
    createdAt: now().toUtc().subtract(const Duration(days: 12)),
    executedAt: now().toUtc().subtract(const Duration(days: 6)),
    distributionArea: const LocalizedText('حي النسيم، الرياض', 'Al Naseem, Riyadh'),
    familiesServed: 14,
    proof: const [
      CharityProof(isVideo: true, url: 'https://jazla-sa.com/media/charity/118.mp4'),
      CharityProof(isVideo: false, url: 'assets/images/butchers.jpg'),
    ],
  );

  late final List<Contribution> _mine = [
    Contribution(
      id: 'ct-118',
      sacrifice: _executed,
      shares: 1,
      amountHalalas: 120000,
      intention: CharityIntention.onBehalf,
      onBehalfOf: 'عبدالله ونورة المطيري',
      status: ContributionStatus.paid,
      createdAt: now().toUtc().subtract(const Duration(days: 10)),
      paidAt: now().toUtc().subtract(const Duration(days: 10)),
    ),
  ];

  Future<void> _wait() => delay > Duration.zero ? Future<void>.delayed(delay) : Future.value();

  @override
  Future<CharityStats> stats() async {
    await _wait();
    return (shares: 91, sacrificesExecuted: 12, familiesServed: 140);
  }

  @override
  Future<List<CharitySacrifice>> openSacrifices() async {
    await _wait();
    return [if (_open.status == SacrificeStatus.open) _open];
  }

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
    await _wait();
    if (sacrificeId != _open.id || shares < 1 || shares > _open.shareCap) {
      throw const ApiError(code: 'CHARITY_SHARES_UNAVAILABLE');
    }
    if (paymentMethod == PaymentMethodCode.wallet) {
      final total = _open.priceHalalasPerShare * shares;
      final w = wallet;
      if (w == null || w.balance < total) throw const ApiError(code: 'WALLET_INSUFFICIENT');
      w.balance -= total;
    }
    final left = _open.remainingShares - shares;
    _open = CharitySacrifice(
      id: _open.id,
      number: _open.number,
      animal: _open.animal,
      status: left == 0 ? SacrificeStatus.full : SacrificeStatus.open,
      totalShares: _open.totalShares,
      remainingShares: left,
      maxSharesPerContribution: _open.maxSharesPerContribution,
      priceHalalasPerShare: _open.priceHalalasPerShare,
      createdAt: _open.createdAt,
    );
    final c = Contribution(
      id: 'ct-${_mine.length + 200}',
      sacrifice: _open,
      shares: shares,
      amountHalalas: _open.priceHalalasPerShare * shares,
      intention: intention,
      onBehalfOf: intention == CharityIntention.self ? null : onBehalfOf?.trim(),
      status: ContributionStatus.paid,
      createdAt: now().toUtc(),
      paidAt: now().toUtc(),
    );
    _mine.add(c);
    return (contribution: c, action: null);
  }

  @override
  Future<Contribution> contribution(String id) async =>
      (await mine()).firstWhere((c) => c.id == id, orElse: () => throw const ApiError(code: 'NOT_FOUND'));

  @override
  Future<List<Contribution>> mine() async {
    await _wait();
    // A contribution shows its sacrifice as it is now.
    return [
      for (final c in _mine.reversed)
        c.sacrifice.id == _open.id
            ? Contribution(
                id: c.id,
                sacrifice: _open,
                shares: c.shares,
                amountHalalas: c.amountHalalas,
                intention: c.intention,
                onBehalfOf: c.onBehalfOf,
                status: c.status,
                createdAt: c.createdAt,
                paidAt: c.paidAt,
              )
            : c,
    ];
  }
}
