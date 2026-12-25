//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
enum OccasionPaymentPartStatus {
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
      @JsonValue(r'locked')
      locked(r'locked'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
      @JsonValue(r'due')
      due(r'due'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
      @JsonValue(r'pending')
      pending(r'pending'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
      @JsonValue(r'paid')
      paid(r'paid'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
      @JsonValue(r'cod')
      cod(r'cod'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
      @JsonValue(r'void')
      void_(r'void'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
      @JsonValue(r'refunded')
      refunded(r'refunded'),
          /// `locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionPaymentPartStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
