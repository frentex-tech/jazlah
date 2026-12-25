//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/conversation_last_message_response_dto.dart';
import 'package:jazla_api/src/model/conversation_read_only_reason.dart';
import 'package:jazla_api/src/model/chat_role.dart';
import 'package:jazla_api/src/model/conversation_context_response_dto.dart';
import 'package:jazla_api/src/model/conversation_counterpart_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'conversation_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ConversationResponseDto {
  /// Returns a new [ConversationResponseDto] instance.
  ConversationResponseDto({

    required  this.id,

    required  this.context,

    required  this.myRole,

    required  this.counterpart,

    required  this.lastMessage,

    required  this.unreadCount,

    required  this.counterpartReadUpToMessageId,

    required  this.blockedByMe,

    required  this.blockedMe,

    required  this.canSend,

    required  this.readOnlyReason,

    required  this.lastMessageAt,

    required  this.createdAt,
  });

      /// The conversation id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The listing’s or request’s card.
  @JsonKey(
    
    name: r'context',
    required: true,
    includeIfNull: false,
  )


  final ConversationContextResponseDto context;



      /// The caller’s side.
  @JsonKey(
    
    name: r'myRole',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ChatRole.unknownDefaultOpenApi,
  )


  final ChatRole myRole;



      /// The other participant.
  @JsonKey(
    
    name: r'counterpart',
    required: true,
    includeIfNull: false,
  )


  final ConversationCounterpartResponseDto counterpart;



      /// The newest message; null before the first.
  @JsonKey(
    
    name: r'lastMessage',
    required: true,
    includeIfNull: true,
  )


  final ConversationLastMessageResponseDto? lastMessage;



      /// The other user’s messages the caller has not read.
  @JsonKey(
    
    name: r'unreadCount',
    required: true,
    includeIfNull: false,
  )


  final num unreadCount;



      /// The caller’s newest message the other user has read: ✓✓ on every message of the caller at or before it by (createdAt, id); null for none.
  @JsonKey(
    
    name: r'counterpartReadUpToMessageId',
    required: true,
    includeIfNull: true,
  )


  final String? counterpartReadUpToMessageId;



      /// The caller blocked the other user.
  @JsonKey(
    
    name: r'blockedByMe',
    required: true,
    includeIfNull: false,
  )


  final bool blockedByMe;



      /// The other user blocked the caller.
  @JsonKey(
    
    name: r'blockedMe',
    required: true,
    includeIfNull: false,
  )


  final bool blockedMe;



      /// Whether the composer shows: true only while `readOnlyReason` is null.
  @JsonKey(
    
    name: r'canSend',
    required: true,
    includeIfNull: false,
  )


  final bool canSend;



      /// Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.
  @JsonKey(
    
    name: r'readOnlyReason',
    required: true,
    includeIfNull: true,
  unknownEnumValue: ConversationReadOnlyReason.unknownDefaultOpenApi,
  )


  final ConversationReadOnlyReason? readOnlyReason;



      /// The last message time, or `createdAt` before any; the list sorts on it.
  @JsonKey(
    
    name: r'lastMessageAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime lastMessageAt;



      /// When the conversation was opened (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ConversationResponseDto &&
      other.id == id &&
      other.context == context &&
      other.myRole == myRole &&
      other.counterpart == counterpart &&
      other.lastMessage == lastMessage &&
      other.unreadCount == unreadCount &&
      other.counterpartReadUpToMessageId == counterpartReadUpToMessageId &&
      other.blockedByMe == blockedByMe &&
      other.blockedMe == blockedMe &&
      other.canSend == canSend &&
      other.readOnlyReason == readOnlyReason &&
      other.lastMessageAt == lastMessageAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        context.hashCode +
        myRole.hashCode +
        counterpart.hashCode +
        (lastMessage == null ? 0 : lastMessage.hashCode) +
        unreadCount.hashCode +
        (counterpartReadUpToMessageId == null ? 0 : counterpartReadUpToMessageId.hashCode) +
        blockedByMe.hashCode +
        blockedMe.hashCode +
        canSend.hashCode +
        (readOnlyReason == null ? 0 : readOnlyReason.hashCode) +
        lastMessageAt.hashCode +
        createdAt.hashCode;

  factory ConversationResponseDto.fromJson(Map<String, dynamic> json) => _$ConversationResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ConversationResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

