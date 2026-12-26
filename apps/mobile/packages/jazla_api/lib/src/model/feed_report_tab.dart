//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';


enum FeedReportTab {
      @JsonValue(r'open')
      open(r'open'),
      @JsonValue(r'in_review')
      inReview(r'in_review'),
      @JsonValue(r'closed')
      closed(r'closed'),
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedReportTab(this.value);

  final String value;

  @override
  String toString() => value;
}
