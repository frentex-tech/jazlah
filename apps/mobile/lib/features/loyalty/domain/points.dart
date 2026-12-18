import 'package:flutter/foundation.dart';

// Loyalty points (LOY-API-1 #497): `PointsResponseDto` and `PointsTransactionResponseDto`. Rates and bonuses
// all come from the API; the app fixes none of them.

/// The customer's level and what is left to the next (coming on GET /v1/customer/points; hidden while absent).
@immutable
class PointsTier {
  const PointsTier({required this.current, required this.pointsToNext, this.next});

  /// A level code (`silver`, `gold`…).
  final String current;
  final String? next;
  final int pointsToNext;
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
