//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The caller’s side.
enum ChatRole {
          /// The caller’s side.
      @JsonValue(r'buyer')
      buyer(r'buyer'),
          /// The caller’s side.
      @JsonValue(r'seller')
      seller(r'seller'),
          /// The caller’s side.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ChatRole(this.value);

  final String value;

  @override
  String toString() => value;
}
