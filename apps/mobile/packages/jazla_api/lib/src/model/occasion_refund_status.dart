//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Where it is.
enum OccasionRefundStatus {
          /// Where it is.
      @JsonValue(r'pending')
      pending(r'pending'),
          /// Where it is.
      @JsonValue(r'succeeded')
      succeeded(r'succeeded'),
          /// Where it is.
      @JsonValue(r'failed')
      failed(r'failed'),
          /// Where it is.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionRefundStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
