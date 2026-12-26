//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What is reported; a `conversation` report needs the `chat` flag, the others `feed`.
enum FeedReportTargetType {
          /// What is reported; a `conversation` report needs the `chat` flag, the others `feed`.
      @JsonValue(r'listing')
      listing(r'listing'),
          /// What is reported; a `conversation` report needs the `chat` flag, the others `feed`.
      @JsonValue(r'buy_request')
      buyRequest(r'buy_request'),
          /// What is reported; a `conversation` report needs the `chat` flag, the others `feed`.
      @JsonValue(r'conversation')
      conversation(r'conversation'),
          /// What is reported; a `conversation` report needs the `chat` flag, the others `feed`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedReportTargetType(this.value);

  final String value;

  @override
  String toString() => value;
}
