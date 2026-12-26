//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What may be done now: both while pending, none once decided.
enum FeedSellerApplicationAction {
          /// What may be done now: both while pending, none once decided.
      @JsonValue(r'approve')
      approve(r'approve'),
          /// What may be done now: both while pending, none once decided.
      @JsonValue(r'reject')
      reject(r'reject'),
          /// What may be done now: both while pending, none once decided.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedSellerApplicationAction(this.value);

  final String value;

  @override
  String toString() => value;
}
