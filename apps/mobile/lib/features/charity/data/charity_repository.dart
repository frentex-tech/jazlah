import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/charity/domain/charity.dart';

/// The customer side of Sahm Al-Khair (CHR-API, #497). Until the typed client has it, the mock serves `USE_MOCKS`
/// and tests and the real build answers NOT_IMPLEMENTED (its entry points stay behind `charity`).
abstract interface class CharityRepository {
  /// GET /v1/public/charity/sacrifices?status=open.
  Future<List<CharitySacrifice>> openSacrifices();

  /// POST /v1/customer/charity/contributions. Throws CHARITY_SHARES_UNAVAILABLE when the batch filled meanwhile.
  Future<Contribution> contribute({
    required String sacrificeId,
    required int shares,
    required CharityIntention intention,
    String? onBehalfOf,
  });

  /// GET /v1/customer/charity/contributions, newest first.
  Future<List<Contribution>> mine();
}

class PendingCharityRepository implements CharityRepository {
  const PendingCharityRepository();

  static const _pending = ApiError(code: 'NOT_IMPLEMENTED');

  @override
  Future<List<CharitySacrifice>> openSacrifices() => Future.error(_pending);

  @override
  Future<Contribution> contribute({
    required String sacrificeId,
    required int shares,
    required CharityIntention intention,
    String? onBehalfOf,
  }) => Future.error(_pending);

  @override
  Future<List<Contribution>> mine() => Future.error(_pending);
}

/// Sahm Al-Khair in memory (USE_MOCKS and tests), with the API's defaults: a camel of 7 shares at 1,200 SAR
/// (batch 124, 5 taken) and an executed batch 118 the customer had a share in. Payment always succeeds.
class MockCharityRepository implements CharityRepository {
  MockCharityRepository({DateTime Function()? now, this.delay = const Duration(milliseconds: 400)})
    : now = now ?? DateTime.now;

  final DateTime Function() now;
  final Duration delay;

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
  Future<List<CharitySacrifice>> openSacrifices() async {
    await _wait();
    return [if (_open.status == SacrificeStatus.open) _open];
  }

  @override
  Future<Contribution> contribute({
    required String sacrificeId,
    required int shares,
    required CharityIntention intention,
    String? onBehalfOf,
  }) async {
    await _wait();
    if (sacrificeId != _open.id || shares < 1 || shares > _open.remainingShares) {
      throw const ApiError(code: 'CHARITY_SHARES_UNAVAILABLE');
    }
    final left = _open.remainingShares - shares;
    _open = CharitySacrifice(
      id: _open.id,
      number: _open.number,
      animal: _open.animal,
      status: left == 0 ? SacrificeStatus.full : SacrificeStatus.open,
      totalShares: _open.totalShares,
      remainingShares: left,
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
    return c;
  }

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
