//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The animal.
enum CharityAnimal {
          /// The animal.
      @JsonValue(r'camel')
      camel(r'camel'),
          /// The animal.
      @JsonValue(r'cow')
      cow(r'cow'),
          /// The animal.
      @JsonValue(r'sheep')
      sheep(r'sheep'),
          /// The animal.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const CharityAnimal(this.value);

  final String value;

  @override
  String toString() => value;
}
