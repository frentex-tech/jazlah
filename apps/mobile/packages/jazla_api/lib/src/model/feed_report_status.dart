//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Its status; the app does not show it.
enum FeedReportStatus {
          /// Its status; the app does not show it.
      @JsonValue(r'open')
      open(r'open'),
          /// Its status; the app does not show it.
      @JsonValue(r'in_review')
      inReview(r'in_review'),
          /// Its status; the app does not show it.
      @JsonValue(r'actioned')
      actioned(r'actioned'),
          /// Its status; the app does not show it.
      @JsonValue(r'dismissed')
      dismissed(r'dismissed'),
          /// Its status; the app does not show it.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedReportStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
