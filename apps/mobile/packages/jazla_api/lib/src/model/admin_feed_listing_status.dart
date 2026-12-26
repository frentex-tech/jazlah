//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Its status; `deleted` listings are never shown.
enum AdminFeedListingStatus {
          /// Its status; `deleted` listings are never shown.
      @JsonValue(r'active')
      active(r'active'),
          /// Its status; `deleted` listings are never shown.
      @JsonValue(r'paused')
      paused(r'paused'),
          /// Its status; `deleted` listings are never shown.
      @JsonValue(r'expired')
      expired(r'expired'),
          /// Its status; `deleted` listings are never shown.
      @JsonValue(r'removed')
      removed(r'removed'),
          /// Its status; `deleted` listings are never shown.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const AdminFeedListingStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
