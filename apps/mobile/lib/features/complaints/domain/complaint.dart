import 'package:flutter/foundation.dart';

/// The kinds a customer picks (Figma 135-65288).
enum ComplaintType {
  quality('product_quality'),
  missing('missing_items'),
  late('late_delivery'),
  other('other');

  const ComplaintType(this.code);

  final String code;
}

/// Where the complaint is: received, being reviewed, resolved or rejected.
enum ComplaintStatus {
  open('open'),
  inReview('in_review'),
  resolved('resolved'),
  rejected('rejected');

  const ComplaintStatus(this.code);

  final String code;

  bool get done => this == resolved || this == rejected;
}

@immutable
class Complaint {
  const Complaint({
    required this.id,
    required this.number,
    required this.orderId,
    required this.orderNumber,
    required this.type,
    required this.status,
    required this.description,
    required this.photos,
    required this.createdAt,
    this.resolution,
    this.refundHalalas,
    this.refundToCard = false,
  });

  final String id;

  /// «C-2031».
  final String number;
  final String orderId;
  final String orderNumber;
  final ComplaintType type;
  final ComplaintStatus status;
  final String description;

  /// Photo URLs (or local paths in the mock).
  final List<String> photos;

  /// UTC.
  final DateTime createdAt;

  /// The support team's answer once done.
  final String? resolution;

  /// What came back to the customer, when the decision refunds.
  final int? refundHalalas;

  /// The refund went back to the card; otherwise to the wallet.
  final bool refundToCard;
}
