//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'chat_unread_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ChatUnreadResponseDto {
  /// Returns a new [ChatUnreadResponseDto] instance.
  ChatUnreadResponseDto({

    required  this.conversations,

    required  this.messages,
  });

      /// Conversations with at least one unread message.
  @JsonKey(
    
    name: r'conversations',
    required: true,
    includeIfNull: false,
  )


  final num conversations;



      /// Their unread messages, in total.
  @JsonKey(
    
    name: r'messages',
    required: true,
    includeIfNull: false,
  )


  final num messages;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ChatUnreadResponseDto &&
      other.conversations == conversations &&
      other.messages == messages;

    @override
    int get hashCode =>
        conversations.hashCode +
        messages.hashCode;

  factory ChatUnreadResponseDto.fromJson(Map<String, dynamic> json) => _$ChatUnreadResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ChatUnreadResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

