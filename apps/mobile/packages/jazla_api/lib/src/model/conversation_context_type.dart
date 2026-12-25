//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What the conversation is about: a listing («تواصل مع البائع», the caller is the buyer) or a buy request (the caller is the responding seller).
enum ConversationContextType {
          /// What the conversation is about: a listing («تواصل مع البائع», the caller is the buyer) or a buy request (the caller is the responding seller).
      @JsonValue(r'feed_listing')
      listing(r'feed_listing'),
          /// What the conversation is about: a listing («تواصل مع البائع», the caller is the buyer) or a buy request (the caller is the responding seller).
      @JsonValue(r'feed_buy_request')
      buyRequest(r'feed_buy_request'),
          /// What the conversation is about: a listing («تواصل مع البائع», the caller is the buyer) or a buy request (the caller is the responding seller).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ConversationContextType(this.value);

  final String value;

  @override
  String toString() => value;
}
