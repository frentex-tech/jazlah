//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/chat_message_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'send_chat_message_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SendChatMessageDto {
  /// Returns a new [SendChatMessageDto] instance.
  SendChatMessageDto({

    required  this.clientMessageId,

    required  this.type,

     this.body,

     this.mediaId,
  });

      /// A UUID the app makes per message; resend the same one on retry and the stored message answers (200).
  @JsonKey(
    
    name: r'clientMessageId',
    required: true,
    includeIfNull: false,
  )


  final String clientMessageId;



      /// Text or image.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ChatMessageType.unknownDefaultOpenApi,
  )


  final ChatMessageType type;



      /// Trimmed. Text: required, 1 to 2,000 characters. Image: an optional caption up to 2,000; blank is none.
  @JsonKey(
    
    name: r'body',
    required: false,
    includeIfNull: false,
  )


  final String? body;



      /// Image only, required: the caller’s confirmed `chat.image` upload, not used by another message (VALIDATION_FAILED on `mediaId` otherwise). Ignored for text.
  @JsonKey(
    
    name: r'mediaId',
    required: false,
    includeIfNull: false,
  )


  final String? mediaId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is SendChatMessageDto &&
      other.clientMessageId == clientMessageId &&
      other.type == type &&
      other.body == body &&
      other.mediaId == mediaId;

    @override
    int get hashCode =>
        clientMessageId.hashCode +
        type.hashCode +
        (body == null ? 0 : body.hashCode) +
        mediaId.hashCode;

  factory SendChatMessageDto.fromJson(Map<String, dynamic> json) => _$SendChatMessageDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SendChatMessageDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

