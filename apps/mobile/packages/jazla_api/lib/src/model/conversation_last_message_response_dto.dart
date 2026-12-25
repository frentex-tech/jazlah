//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/chat_message_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'conversation_last_message_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ConversationLastMessageResponseDto {
  /// Returns a new [ConversationLastMessageResponseDto] instance.
  ConversationLastMessageResponseDto({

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



      /// Text or image.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ChatMessageType.unknownDefaultOpenApi,
  )


  final ChatMessageType type;



      /// The text, or an image’s caption; null for an image without one (show «📷 صورة» / \"📷 Photo\").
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



      /// When the server stored it (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ConversationLastMessageResponseDto &&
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

  factory ConversationLastMessageResponseDto.fromJson(Map<String, dynamic> json) => _$ConversationLastMessageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ConversationLastMessageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

