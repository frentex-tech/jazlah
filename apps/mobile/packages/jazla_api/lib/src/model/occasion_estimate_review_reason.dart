//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why it would wait: `carcasses` or `amount` (notes are not part of an estimate); null when it would not.
enum OccasionEstimateReviewReason {
          /// Why it would wait: `carcasses` or `amount` (notes are not part of an estimate); null when it would not.
      @JsonValue(r'carcasses')
      carcasses(r'carcasses'),
          /// Why it would wait: `carcasses` or `amount` (notes are not part of an estimate); null when it would not.
      @JsonValue(r'amount')
      amount(r'amount'),
          /// Why it would wait: `carcasses` or `amount` (notes are not part of an estimate); null when it would not.
      @JsonValue(r'notes')
      notes(r'notes'),
          /// Why it would wait: `carcasses` or `amount` (notes are not part of an estimate); null when it would not.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionEstimateReviewReason(this.value);

  final String value;

  @override
  String toString() => value;
}
