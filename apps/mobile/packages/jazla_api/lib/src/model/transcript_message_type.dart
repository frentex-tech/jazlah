//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// A text or an image message.
enum TranscriptMessageType {
          /// A text or an image message.
      @JsonValue(r'text')
      text(r'text'),
          /// A text or an image message.
      @JsonValue(r'image')
      image(r'image'),
          /// A text or an image message.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const TranscriptMessageType(this.value);

  final String value;

  @override
  String toString() => value;
}
