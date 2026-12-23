//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why it waits or waited for an admin quote: `carcasses`, `amount`, `notes`, `change_request`; null when quoted automatically.
enum OccasionReviewReason {
          /// Why it waits or waited for an admin quote: `carcasses`, `amount`, `notes`, `change_request`; null when quoted automatically.
      @JsonValue(r'carcasses')
      carcasses(r'carcasses'),
          /// Why it waits or waited for an admin quote: `carcasses`, `amount`, `notes`, `change_request`; null when quoted automatically.
      @JsonValue(r'amount')
      amount(r'amount'),
          /// Why it waits or waited for an admin quote: `carcasses`, `amount`, `notes`, `change_request`; null when quoted automatically.
      @JsonValue(r'notes')
      notes(r'notes'),
          /// Why it waits or waited for an admin quote: `carcasses`, `amount`, `notes`, `change_request`; null when quoted automatically.
      @JsonValue(r'change_request')
      changeRequest(r'change_request'),
          /// Why it waits or waited for an admin quote: `carcasses`, `amount`, `notes`, `change_request`; null when quoted automatically.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionReviewReason(this.value);

  final String value;

  @override
  String toString() => value;
}
