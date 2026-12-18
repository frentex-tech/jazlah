import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/charity/domain/charity.dart';

/// CHR-API-1's customer side of Sahm Al-Khair (run by Jazlah itself). Not in `openapi.json` yet: the mock serves
/// `USE_MOCKS` and tests; the real build answers NOT_IMPLEMENTED (and its entry points stay behind `charity`).
abstract interface class CharityRepository {
  Future<CharityHome> home();

  /// Contributes [shares] of [kind] and pays for them. Throws `SHARES_UNAVAILABLE` when the batch filled meanwhile.
  Future<Contribution> contribute({
    required CharityKind kind,
    required int shares,
    required CharityIntention intention,
    required bool wantsProof,
    String? onBehalfOf,
    String? message,
  });

  Future<MyContributions> mine();
}

class PendingCharityRepository implements CharityRepository {
  const PendingCharityRepository();

  static const _pending = ApiError(code: 'NOT_IMPLEMENTED');

  @override
  Future<CharityHome> home() => Future.error(_pending);

  @override
  Future<Contribution> contribute({
    required CharityKind kind,
    required int shares,
    required CharityIntention intention,
    required bool wantsProof,
    String? onBehalfOf,
    String? message,
  }) => Future.error(_pending);

  @override
  Future<MyContributions> mine() => Future.error(_pending);
}

/// Sahm Al-Khair in memory (USE_MOCKS and tests): batch 124 of a camel with 5 of 7 shares taken, a calf batch,
/// a whole sheep, and one distributed contribution. Payment always succeeds; a full batch refuses more shares.
class MockCharityRepository implements CharityRepository {
  MockCharityRepository({DateTime Function()? now, this.delay = const Duration(milliseconds: 400)})
    : now = now ?? DateTime.now;

  final DateTime Function() now;
  final Duration delay;

  final Map<CharityKind, int> _taken = {CharityKind.camelShare: 5, CharityKind.calfShare: 2};
  final Map<CharityKind, int> _numbers = {CharityKind.camelShare: 124, CharityKind.calfShare: 37};
  late final List<Contribution> _mine = [
    Contribution(
      id: 'ct-118',
      kind: CharityKind.camelShare,
      name: _names[CharityKind.camelShare]!,
      shares: 1,
      amountHalalas: 52000,
      intention: CharityIntention.parents,
      onBehalfOf: 'عبدالله ونورة المطيري',
      status: ContributionStatus.distributed,
      createdAt: now().toUtc().subtract(const Duration(days: 10)),
      batchNumber: 118,
      wantsProof: true,
      videoUrl: 'https://jazla-sa.com/media/charity/118.mp4',
      thumbnailUrl: 'assets/images/lamb-raw.jpg',
      familiesServed: 14,
      distributionArea: const LocalizedText('حي النسيم', 'Al Naseem'),
      distributedAt: now().toUtc().subtract(const Duration(days: 6)),
    ),
  ];

  static const Map<CharityKind, LocalizedText> _names = {
    CharityKind.camelShare: LocalizedText('حاشي صدقة', 'Charity camel'),
    CharityKind.calfShare: LocalizedText('عجل صدقة', 'Charity calf'),
    CharityKind.wholeSheep: LocalizedText('ذبيحة غنم كاملة', 'Whole sheep'),
  };

  static const Map<CharityKind, int> _prices = {
    CharityKind.camelShare: 52000,
    CharityKind.calfShare: 38000,
    CharityKind.wholeSheep: 115000,
  };

  Future<void> _wait() => delay > Duration.zero ? Future<void>.delayed(delay) : Future.value();

  /// Riyadh date [days] from now.
  String _day(int days) {
    final r = now().toUtc().add(Duration(hours: 3, days: days));
    return '${r.year}-${r.month.toString().padLeft(2, '0')}-${r.day.toString().padLeft(2, '0')}';
  }

  CharityBatch? _batch(CharityKind kind) => kind == CharityKind.wholeSheep
      ? null
      : CharityBatch(
          id: 'b-${_numbers[kind]}',
          number: _numbers[kind]!,
          sharesTotal: 7,
          sharesTaken: _taken[kind]!,
          slaughterDate: _day(3),
        );

  @override
  Future<CharityHome> home() async {
    await _wait();
    return CharityHome(
      heroImageUrl: 'assets/images/butchers.jpg',
      animalsThisMonth: 86,
      familiesThisMonth: 1240,
      mealsThisMonth: 9300,
      options: [
        for (final k in CharityKind.values)
          CharityOption(
            kind: k,
            name: switch (k) {
              CharityKind.camelShare => const LocalizedText('سبع حاشي', 'A seventh of a camel'),
              CharityKind.calfShare => const LocalizedText('سبع عجل', 'A seventh of a calf'),
              CharityKind.wholeSheep => const LocalizedText('ذبيحة غنم كاملة', 'A whole sheep'),
            },
            priceHalalas: _prices[k]!,
            sharesPerAnimal: k == CharityKind.wholeSheep ? 1 : 7,
            imageUrl: 'assets/images/lamb-raw.jpg',
            batch: _batch(k),
          ),
      ],
    );
  }

  @override
  Future<Contribution> contribute({
    required CharityKind kind,
    required int shares,
    required CharityIntention intention,
    required bool wantsProof,
    String? onBehalfOf,
    String? message,
  }) async {
    await _wait();
    final batch = _batch(kind);
    if (shares < 1 || (batch != null && shares > batch.sharesLeft)) {
      throw const ApiError(code: 'SHARES_UNAVAILABLE');
    }
    if (batch != null) _taken[kind] = _taken[kind]! + shares;
    final amount = _prices[kind]! * shares;
    final c = Contribution(
      id: 'ct-${_mine.length + 200}',
      kind: kind,
      name: _names[kind]!,
      shares: shares,
      amountHalalas: amount,
      intention: intention,
      onBehalfOf: intention == CharityIntention.self ? null : onBehalfOf?.trim(),
      status: ContributionStatus.awaitingSlaughter,
      createdAt: now().toUtc(),
      batchNumber: batch?.number,
      sharesLeft: batch == null ? null : batch.sharesLeft - shares,
      slaughterDate: _day(batch == null ? 2 : 3),
      wantsProof: wantsProof,
      distributionArea: const LocalizedText('أسر مسجّلة في الرياض', 'Registered families in Riyadh'),
      pointsEarned: amount * charityPointsPerHundredRiyals ~/ 10000,
    );
    _mine.add(c);
    return c;
  }

  @override
  Future<MyContributions> mine() async {
    await _wait();
    final items = [..._mine]..sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return MyContributions(
      items: items,
      totalHalalas: items.fold(0, (s, c) => s + c.amountHalalas),
      familiesServed: items.fold(0, (s, c) => s + (c.familiesServed ?? 0)),
    );
  }
}
