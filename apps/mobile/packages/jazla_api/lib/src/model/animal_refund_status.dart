//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The refund of a paid deposit after a vendor cancel: `pending` until a card refund is confirmed, `refunded` once done; else null.
enum AnimalRefundStatus {
          /// The refund of a paid deposit after a vendor cancel: `pending` until a card refund is confirmed, `refunded` once done; else null.
      @JsonValue(r'pending')
      pending(r'pending'),
          /// The refund of a paid deposit after a vendor cancel: `pending` until a card refund is confirmed, `refunded` once done; else null.
      @JsonValue(r'refunded')
      refunded(r'refunded'),
          /// The refund of a paid deposit after a vendor cancel: `pending` until a card refund is confirmed, `refunded` once done; else null.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const AnimalRefundStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
