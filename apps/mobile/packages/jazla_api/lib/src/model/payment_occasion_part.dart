//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// A payment line of an occasion order: the part it paid (`deposit`, `balance`, `full`; each captured payment is its own line). Null for every other line.
enum PaymentOccasionPart {
          /// A payment line of an occasion order: the part it paid (`deposit`, `balance`, `full`; each captured payment is its own line). Null for every other line.
      @JsonValue(r'deposit')
      deposit(r'deposit'),
          /// A payment line of an occasion order: the part it paid (`deposit`, `balance`, `full`; each captured payment is its own line). Null for every other line.
      @JsonValue(r'balance')
      balance(r'balance'),
          /// A payment line of an occasion order: the part it paid (`deposit`, `balance`, `full`; each captured payment is its own line). Null for every other line.
      @JsonValue(r'full')
      full(r'full'),
          /// A payment line of an occasion order: the part it paid (`deposit`, `balance`, `full`; each captured payment is its own line). Null for every other line.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const PaymentOccasionPart(this.value);

  final String value;

  @override
  String toString() => value;
}
