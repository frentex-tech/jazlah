//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Its status.
enum AdminFeedBuyRequestStatus {
          /// Its status.
      @JsonValue(r'open')
      open(r'open'),
          /// Its status.
      @JsonValue(r'closed')
      closed(r'closed'),
          /// Its status.
      @JsonValue(r'expired')
      expired(r'expired'),
          /// Its status.
      @JsonValue(r'removed')
      removed(r'removed'),
          /// Its status.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const AdminFeedBuyRequestStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
