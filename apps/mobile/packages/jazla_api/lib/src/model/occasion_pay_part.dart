//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `deposit` or `full` for the first payment (from `accepted`, before `quoteExpiresAt`); `balance` after the deposit.
enum OccasionPayPart {
          /// `deposit` or `full` for the first payment (from `accepted`, before `quoteExpiresAt`); `balance` after the deposit.
      @JsonValue(r'deposit')
      deposit(r'deposit'),
          /// `deposit` or `full` for the first payment (from `accepted`, before `quoteExpiresAt`); `balance` after the deposit.
      @JsonValue(r'full')
      full(r'full'),
          /// `deposit` or `full` for the first payment (from `accepted`, before `quoteExpiresAt`); `balance` after the deposit.
      @JsonValue(r'balance')
      balance(r'balance'),
          /// `deposit` or `full` for the first payment (from `accepted`, before `quoteExpiresAt`); `balance` after the deposit.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionPayPart(this.value);

  final String value;

  @override
  String toString() => value;
}
