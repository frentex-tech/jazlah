//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Where it is.
enum CharitySacrificeStatus {
          /// Where it is.
      @JsonValue(r'open')
      open(r'open'),
          /// Where it is.
      @JsonValue(r'full')
      full(r'full'),
          /// Where it is.
      @JsonValue(r'executed')
      executed(r'executed'),
          /// Where it is.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const CharitySacrificeStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
