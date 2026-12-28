//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why the day can’t be taken (the checkout days’ codes); null when available.
enum DayUnavailableReason {
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'PAST_CUTOFF')
      PAST_CUTOFF(r'PAST_CUTOFF'),
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'CLOSED')
      CLOSED(r'CLOSED'),
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'FULL')
      FULL(r'FULL'),
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'OUTSIDE_HORIZON')
      OUTSIDE_HORIZON(r'OUTSIDE_HORIZON'),
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'VENDOR_CLOSED')
      VENDOR_CLOSED(r'VENDOR_CLOSED'),
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'CUT_NOT_ALLOWED')
      CUT_NOT_ALLOWED(r'CUT_NOT_ALLOWED'),
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'COOKING_NOT_ALLOWED')
      COOKING_NOT_ALLOWED(r'COOKING_NOT_ALLOWED'),
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'NOT_SEASON_DAY')
      NOT_SEASON_DAY(r'NOT_SEASON_DAY'),
          /// Why the day can’t be taken (the checkout days’ codes); null when available.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const DayUnavailableReason(this.value);

  final String value;

  @override
  String toString() => value;
}
