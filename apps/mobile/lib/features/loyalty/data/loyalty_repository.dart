import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/loyalty/domain/points.dart';

/// The customer's points (LOY-API-1 #497): `GET /v1/customer/points` and its transactions.
abstract interface class LoyaltyRepository {
  Future<PointsSummary> summary();

  /// Newest first.
  Future<PointsPage> history({String? cursor});
}

class ApiLoyaltyRepository implements LoyaltyRepository {
  ApiLoyaltyRepository(JazlaApi api) : _api = api.getCustomerLoyaltyApi();

  final CustomerLoyaltyApi _api;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<PointsSummary> summary() => _call(() async {
    final p = (await _api.customerGetPoints()).data!;
    return PointsSummary(
      balance: p.balancePoints,
      valueHalalas: p.balanceValueHalalas,
      expiringPoints: p.expiringPoints,
      expiringAt: p.expiringAt?.toUtc(),
      pointsPerRiyal: p.pointsPerRiyal,
      halalasPerPoint: p.halalasPerPoint,
      minimumRedeemPoints: p.minimumRedeemPoints,
      maxRedeemPercent: p.maxRedeemPercent,
      // A level this build doesn't know hides the tier section.
      tier: p.tier.current == LoyaltyTier.unknownDefaultOpenApi
          ? null
          : PointsTier(
              current: p.tier.current.value,
              next: p.tier.nextTier == LoyaltyTier.unknownDefaultOpenApi ? null : p.tier.nextTier?.value,
              pointsToNext: p.tier.pointsToNext ?? 0,
              earnedPoints12m: p.tier.earnedPoints12m,
              nextThreshold: p.tier.nextThreshold,
            ),
      bonuses: {
        for (final b in p.bonusActions)
          if (b.action != PointsBonusActionResponseDtoActionEnum.unknownDefaultOpenApi) b.action.value: b.points,
      },
    );
  });

  @override
  Future<PointsPage> history({String? cursor}) => _call(() async {
    final res = (await _api.customerListPointsTransactions(cursor: cursor)).data!;
    return PointsPage(
      items: [
        for (final t in res.items)
          PointsMove(
            id: t.id,
            type: t.type.value,
            points: t.points,
            createdAt: t.createdAt.toUtc(),
            orderId: t.orderId,
            orderNumber: t.orderNumber,
            orderAmountHalalas: t.orderAmountHalalas,
            note: t.note,
          ),
      ],
      nextCursor: res.nextCursor,
    );
  });
}

/// Points in memory (USE_MOCKS), with the API's defaults (1 point per riyal, a point worth 1 halala).
class MockLoyaltyRepository implements LoyaltyRepository {
  MockLoyaltyRepository({DateTime Function()? now}) : now = now ?? DateTime.now;

  final DateTime Function() now;

  @override
  Future<PointsSummary> summary() async => PointsSummary(
    balance: 240,
    valueHalalas: 240,
    expiringPoints: 60,
    expiringAt: now().toUtc().add(const Duration(days: 13)),
    pointsPerRiyal: 1,
    minimumRedeemPoints: 100,
    maxRedeemPercent: 50,
    bonuses: const {'story_published': 50, 'rating': 20, 'referral': 100},
    tier: const PointsTier(
      current: 'silver',
      next: 'gold',
      pointsToNext: 260,
      earnedPoints12m: 740,
      nextThreshold: 1000,
    ),
  );

  @override
  Future<PointsPage> history({String? cursor}) async {
    final t = now().toUtc();
    return PointsPage(
      items: [
        PointsMove(id: 'p5', type: 'redeem', points: -200, createdAt: t.subtract(const Duration(days: 5))),
        PointsMove(
          id: 'p4',
          type: 'earn',
          points: 338,
          createdAt: t.subtract(const Duration(days: 7)),
          orderId: 'o-past-8',
          orderNumber: '10482',
          orderAmountHalalas: 33800,
        ),
        PointsMove(id: 'p3', type: 'bonus', points: 50, createdAt: t.subtract(const Duration(days: 7))),
        PointsMove(id: 'p2', type: 'expire', points: -40, createdAt: t.subtract(const Duration(days: 48))),
        PointsMove(
          id: 'p1',
          type: 'admin_credit',
          points: 92,
          createdAt: t.subtract(const Duration(days: 50)),
          note: 'تعويض عن تأخير',
        ),
      ],
    );
  }
}
