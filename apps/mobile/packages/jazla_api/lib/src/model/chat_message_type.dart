//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Text or image.
enum ChatMessageType {
          /// Text or image.
      @JsonValue(r'text')
      text(r'text'),
          /// Text or image.
      @JsonValue(r'image')
      image(r'image'),
          /// Text or image.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ChatMessageType(this.value);

  final String value;

  @override
  String toString() => value;
}
