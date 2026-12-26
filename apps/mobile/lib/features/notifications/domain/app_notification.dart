import 'package:flutter/foundation.dart';

/// An inbox item. [route] and [targetId] are the allowlisted `data` (`order`, `charity` or `occasion` with the order,
/// sacrifice or occasion request id); an item without a usable pair is only marked read.
@immutable
class AppNotification {
  const AppNotification({
    required this.id,
    required this.titleAr,
    required this.titleEn,
    required this.bodyAr,
    required this.bodyEn,
    required this.createdAt,
    this.route,
    this.targetId,
    this.conversationId,
    this.readAt,
  });

  final String id;
  final String titleAr;
  final String titleEn;
  final String bodyAr;
  final String bodyEn;
  final String? route;
  final String? targetId;

  /// The chat a seller's reply opened.
  final String? conversationId;
  final DateTime? readAt;
  final DateTime createdAt;
}

typedef NotificationsPage = ({List<AppNotification> items, String? nextCursor});
