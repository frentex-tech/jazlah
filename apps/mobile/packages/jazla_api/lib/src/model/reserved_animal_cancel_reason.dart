//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why it was cancelled (`deposit_expired`, `customer_cancelled`, `vendor_cancelled`); null unless `cancelled`.
enum ReservedAnimalCancelReason {
          /// Why it was cancelled (`deposit_expired`, `customer_cancelled`, `vendor_cancelled`); null unless `cancelled`.
      @JsonValue(r'deposit_expired')
      depositExpired(r'deposit_expired'),
          /// Why it was cancelled (`deposit_expired`, `customer_cancelled`, `vendor_cancelled`); null unless `cancelled`.
      @JsonValue(r'customer_cancelled')
      customerCancelled(r'customer_cancelled'),
          /// Why it was cancelled (`deposit_expired`, `customer_cancelled`, `vendor_cancelled`); null unless `cancelled`.
      @JsonValue(r'vendor_cancelled')
      vendorCancelled(r'vendor_cancelled'),
          /// Why it was cancelled (`deposit_expired`, `customer_cancelled`, `vendor_cancelled`); null unless `cancelled`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ReservedAnimalCancelReason(this.value);

  final String value;

  @override
  String toString() => value;
}
