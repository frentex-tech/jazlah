//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What an admin can do now.
enum OccasionAdminAction {
          /// What an admin can do now.
      @JsonValue(r'quote')
      quote(r'quote'),
          /// What an admin can do now.
      @JsonValue(r'reject')
      reject(r'reject'),
          /// What an admin can do now.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OccasionAdminAction(this.value);

  final String value;

  @override
  String toString() => value;
}
