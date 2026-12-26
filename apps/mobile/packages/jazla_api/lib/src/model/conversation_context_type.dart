//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// A listing or a buy request.
enum ConversationContextType {
          /// A listing or a buy request.
      @JsonValue(r'feed_listing')
      listing(r'feed_listing'),
          /// A listing or a buy request.
      @JsonValue(r'feed_buy_request')
      buyRequest(r'feed_buy_request'),
          /// A listing or a buy request.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ConversationContextType(this.value);

  final String value;

  @override
  String toString() => value;
}
