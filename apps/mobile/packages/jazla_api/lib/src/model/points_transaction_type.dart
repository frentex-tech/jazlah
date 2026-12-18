//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why it moved.
enum PointsTransactionType {
          /// Why it moved.
      @JsonValue(r'earn')
      earn(r'earn'),
          /// Why it moved.
      @JsonValue(r'bonus')
      bonus(r'bonus'),
          /// Why it moved.
      @JsonValue(r'redeem')
      redeem(r'redeem'),
          /// Why it moved.
      @JsonValue(r'expire')
      expire(r'expire'),
          /// Why it moved.
      @JsonValue(r'reversal')
      reversal(r'reversal'),
          /// Why it moved.
      @JsonValue(r'admin_credit')
      adminCredit(r'admin_credit'),
          /// Why it moved.
      @JsonValue(r'admin_debit')
      adminDebit(r'admin_debit'),
          /// Why it moved.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const PointsTransactionType(this.value);

  final String value;

  @override
  String toString() => value;
}
