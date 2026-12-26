//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// As of now (D-7): an open request past `expiresAt` reads `expired`. AR/EN labels in feed.md §2.3.
enum FeedBuyRequestStatus {
          /// As of now (D-7): an open request past `expiresAt` reads `expired`. AR/EN labels in feed.md §2.3.
      @JsonValue(r'open')
      open(r'open'),
          /// As of now (D-7): an open request past `expiresAt` reads `expired`. AR/EN labels in feed.md §2.3.
      @JsonValue(r'closed')
      closed(r'closed'),
          /// As of now (D-7): an open request past `expiresAt` reads `expired`. AR/EN labels in feed.md §2.3.
      @JsonValue(r'expired')
      expired(r'expired'),
          /// As of now (D-7): an open request past `expiresAt` reads `expired`. AR/EN labels in feed.md §2.3.
      @JsonValue(r'removed')
      removed(r'removed'),
          /// As of now (D-7): an open request past `expiresAt` reads `expired`. AR/EN labels in feed.md §2.3.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedBuyRequestStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
