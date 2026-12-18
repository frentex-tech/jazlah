//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Where its payment is. Whether the sacrifice is executed is `sacrifice.status`.
enum CharityContributionStatus {
          /// Where its payment is. Whether the sacrifice is executed is `sacrifice.status`.
      @JsonValue(r'pending_payment')
      pendingPayment(r'pending_payment'),
          /// Where its payment is. Whether the sacrifice is executed is `sacrifice.status`.
      @JsonValue(r'paid')
      paid(r'paid'),
          /// Where its payment is. Whether the sacrifice is executed is `sacrifice.status`.
      @JsonValue(r'failed')
      failed(r'failed'),
          /// Where its payment is. Whether the sacrifice is executed is `sacrifice.status`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const CharityContributionStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
