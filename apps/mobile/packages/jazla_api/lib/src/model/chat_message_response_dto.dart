//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/chat_message_image_response_dto.dart';
import 'package:jazla_api/src/model/chat_message_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'chat_message_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ChatMessageResponseDto {
  /// Returns a new [ChatMessageResponseDto] instance.
  ChatMessageResponseDto({

    required  this.id,

    required  this.conversationId,

    required  this.clientMessageId,

    required  this.senderId,

    required  this.sentByMe,

    required  this.type,

    required  this.body,

    required  this.image,

    required  this.readAt,

    required  this.createdAt,
  });

      /// The message id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its conversation.
  @JsonKey(
    
    name: r'conversationId',
    required: true,
    includeIfNull: false,
  )


  final String conversationId;



      /// The UUID the sender’s app gave; it swaps its optimistic bubble by it.
  @JsonKey(
    
    name: r'clientMessageId',
    required: true,
    includeIfNull: false,
  )


  final String clientMessageId;



      /// Who sent it.
  @JsonKey(
    
    name: r'senderId',
    required: true,
    includeIfNull: false,
  )


  final String senderId;



      /// Whether the caller sent it.
  @JsonKey(
    
    name: r'sentByMe',
    required: true,
    includeIfNull: false,
  )


  final bool sentByMe;



      /// Text or image.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ChatMessageType.unknownDefaultOpenApi,
  )


  final ChatMessageType type;



      /// The text (never null), or an image’s caption (null when none).
  @JsonKey(
    
    name: r'body',
    required: true,
    includeIfNull: true,
  )


  final String? body;



      /// The image; null for text.
  @JsonKey(
    
    name: r'image',
    required: true,
    includeIfNull: true,
  )


  final ChatMessageImageResponseDto? image;



      /// When the recipient read it: on my message ✓✓ «تمت القراءة», null ✓ «تم الإرسال».
  @JsonKey(
    
    name: r'readAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? readAt;



      /// Set by the server; the sort order.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ChatMessageResponseDto &&
      other.id == id &&
      other.conversationId == conversationId &&
      other.clientMessageId == clientMessageId &&
      other.senderId == senderId &&
      other.sentByMe == sentByMe &&
      other.type == type &&
      other.body == body &&
      other.image == image &&
      other.readAt == readAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        conversationId.hashCode +
        clientMessageId.hashCode +
        senderId.hashCode +
        sentByMe.hashCode +
        type.hashCode +
        (body == null ? 0 : body.hashCode) +
        (image == null ? 0 : image.hashCode) +
        (readAt == null ? 0 : readAt.hashCode) +
        createdAt.hashCode;

  factory ChatMessageResponseDto.fromJson(Map<String, dynamic> json) => _$ChatMessageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ChatMessageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

