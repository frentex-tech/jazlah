//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `deposit` and `balance`, or `full` once paid in one go.
enum OccasionPaymentPartKind {
          /// `deposit` and `balance`, or `full` once paid in one go.
      @JsonValue(r'deposit')
      deposit(r'deposit'),
          /// `deposit` and `balance`, or `full` once paid in one go.
      @JsonValue(r'balance')
      balance(r'balance'),
          /// `deposit` and `balance`, or `full` once paid in one go.
      @JsonValue(r'full')
      full(r'full'),
          /// `deposit` and `balance`, or `full` once paid in one go.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionPaymentPartKind(this.value);

  final String value;

  @override
  String toString() => value;
}
