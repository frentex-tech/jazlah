//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_conversation_last_message_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedConversationLastMessageResponseDto {
  /// Returns a new [FeedConversationLastMessageResponseDto] instance.
  FeedConversationLastMessageResponseDto({

    required  this.id,

    required  this.type,

    required  this.body,

    required  this.sentByMe,

    required  this.createdAt,
  });

      /// The message id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The message type.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedConversationLastMessageResponseDtoTypeEnum.unknownDefaultOpenApi,
  )


  final FeedConversationLastMessageResponseDtoTypeEnum type;



      /// The text, or an image’s caption (null without one).
  @JsonKey(
    
    name: r'body',
    required: true,
    includeIfNull: true,
  )


  final String? body;



      /// Whether the caller sent it.
  @JsonKey(
    
    name: r'sentByMe',
    required: true,
    includeIfNull: false,
  )


  final bool sentByMe;



      /// When it was sent (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedConversationLastMessageResponseDto &&
      other.id == id &&
      other.type == type &&
      other.body == body &&
      other.sentByMe == sentByMe &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        type.hashCode +
        (body == null ? 0 : body.hashCode) +
        sentByMe.hashCode +
        createdAt.hashCode;

  factory FeedConversationLastMessageResponseDto.fromJson(Map<String, dynamic> json) => _$FeedConversationLastMessageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedConversationLastMessageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The message type.
enum FeedConversationLastMessageResponseDtoTypeEnum {
    /// The message type.
@JsonValue(r'text')
text(r'text'),
    /// The message type.
@JsonValue(r'image')
image(r'image'),
    /// The message type.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedConversationLastMessageResponseDtoTypeEnum(this.value);

final String value;

@override
String toString() => value;
}


