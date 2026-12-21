import 'package:flutter/foundation.dart';

// Loyalty points (LOY-API-1 #497): `PointsResponseDto` and `PointsTransactionResponseDto`. Rates and bonuses
// all come from the API; the app fixes none of them.

/// The customer's level and what is left to the next; [next] is null at the top level.
@immutable
class PointsTier {
  const PointsTier({
    required this.current,
    required this.pointsToNext,
    this.next,
    this.earnedPoints12m = 0,
    this.nextThreshold,
  });

  /// A level code (`silver`, `gold`…).
  final String current;
  final String? next;
  final int pointsToNext;

  /// The points earned in the last 12 months, which the level is computed from (not the spendable balance).
  final int earnedPoints12m;

  /// The 12-month points [next] starts at; null at the top level.
  final int? nextThreshold;

  /// The share of the way to [next], 0..1; null at the top level.
  double? get progress => switch (nextThreshold) {
    final t? when t > 0 => (earnedPoints12m / t).clamp(0, 1).toDouble(),
    _ => null,
  };
}

/// «نقاطي»: the balance, what it is worth, what expires soon and how points are earned.
@immutable
class PointsSummary {
  const PointsSummary({
    required this.balance,
    required this.valueHalalas,
    required this.expiringPoints,
    required this.pointsPerRiyal,
    required this.bonuses,
    this.halalasPerPoint = 1,
    this.minimumRedeemPoints = 0,
    this.maxRedeemPercent = 0,
    this.expiringAt,
    this.tier,
  });

  final int balance;
  final int valueHalalas;

  /// Points that expire within 30 days; 0 for none.
  final int expiringPoints;

  /// UTC, when the earliest of [expiringPoints] expire.
  final DateTime? expiringAt;
  final int pointsPerRiyal;

  /// Action code (`story_published`, `rating`, `referral`…) → points; 0 when the admin turned it off.
  final Map<String, int> bonuses;
  final PointsTier? tier;

  /// What one point is worth at checkout, the fewest points an order may take, and the most of its items (after
  /// the coupon, never the delivery fee) points may pay, in percent.
  final int halalasPerPoint;
  final int minimumRedeemPoints;
  final int maxRedeemPercent;

  /// The points an order with [items] halalas of items after the coupon may take now (the most the rules allow);
  /// null when that is under the minimum.
  int? redeemable(int items) {
    if (halalasPerPoint <= 0) return null;
    final cap = items * maxRedeemPercent ~/ 100 ~/ halalasPerPoint;
    final n = balance < cap ? balance : cap;
    return n > 0 && n >= minimumRedeemPoints ? n : null;
  }
}

/// One movement of the balance.
@immutable
class PointsMove {
  const PointsMove({
    required this.id,
    required this.type,
    required this.points,
    required this.createdAt,
    this.orderId,
    this.orderNumber,
    this.orderAmountHalalas,
    this.note,
  });

  final String id;

  /// `earn`, `bonus`, `redeem`, `expire`, `reversal`, `admin_credit`, `admin_debit`.
  final String type;

  /// Positive added, negative taken.
  final int points;
  final DateTime createdAt;
  final String? orderId;
  final String? orderNumber;
  final int? orderAmountHalalas;

  /// The admin's reason for an adjustment.
  final String? note;
}

@immutable
class PointsPage {
  const PointsPage({required this.items, this.nextCursor});

  final List<PointsMove> items;
  final String? nextCursor;
}
