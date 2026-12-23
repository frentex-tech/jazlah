//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `refunded` (whole).
enum OccasionPaymentPartStatus {
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `refunded` (whole).
      @JsonValue(r'locked')
      locked(r'locked'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `refunded` (whole).
      @JsonValue(r'due')
      due(r'due'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `refunded` (whole).
      @JsonValue(r'pending')
      pending(r'pending'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `refunded` (whole).
      @JsonValue(r'paid')
      paid(r'paid'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `refunded` (whole).
      @JsonValue(r'cod')
      cod(r'cod'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `refunded` (whole).
      @JsonValue(r'refunded')
      refunded(r'refunded'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `refunded` (whole).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionPaymentPartStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
