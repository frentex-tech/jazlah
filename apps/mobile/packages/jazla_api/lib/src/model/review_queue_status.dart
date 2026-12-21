//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';


enum ReviewQueueStatus {
      @JsonValue(r'pending')
      pending(r'pending'),
      @JsonValue(r'approved')
      approved(r'approved'),
      @JsonValue(r'rejected')
      rejected(r'rejected'),
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ReviewQueueStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
