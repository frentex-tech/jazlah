//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Where a refund goes once something is paid (#122): `card` (default; any rest to the wallet) or `wallet`. Nothing is refunded before a payment.
enum OccasionRefundTo {
          /// Where a refund goes once something is paid (#122): `card` (default; any rest to the wallet) or `wallet`. Nothing is refunded before a payment.
      @JsonValue(r'card')
      card(r'card'),
          /// Where a refund goes once something is paid (#122): `card` (default; any rest to the wallet) or `wallet`. Nothing is refunded before a payment.
      @JsonValue(r'wallet')
      wallet(r'wallet'),
          /// Where a refund goes once something is paid (#122): `card` (default; any rest to the wallet) or `wallet`. Nothing is refunded before a payment.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionRefundTo(this.value);

  final String value;

  @override
  String toString() => value;
}
