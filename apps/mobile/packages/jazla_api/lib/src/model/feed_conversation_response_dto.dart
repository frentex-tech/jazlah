//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_conversation_counterpart_response_dto.dart';
import 'package:jazla_api/src/model/feed_conversation_last_message_response_dto.dart';
import 'package:jazla_api/src/model/feed_conversation_context_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_conversation_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedConversationResponseDto {
  /// Returns a new [FeedConversationResponseDto] instance.
  FeedConversationResponseDto({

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



      /// The context card.
  @JsonKey(
    
    name: r'context',
    required: true,
    includeIfNull: false,
  )


  final FeedConversationContextResponseDto context;



      /// The caller’s side.
  @JsonKey(
    
    name: r'myRole',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedConversationResponseDtoMyRoleEnum.unknownDefaultOpenApi,
  )


  final FeedConversationResponseDtoMyRoleEnum myRole;



      /// The other participant.
  @JsonKey(
    
    name: r'counterpart',
    required: true,
    includeIfNull: false,
  )


  final FeedConversationCounterpartResponseDto counterpart;



      /// Null before the first message.
  @JsonKey(
    
    name: r'lastMessage',
    required: true,
    includeIfNull: true,
  )


  final FeedConversationLastMessageResponseDto? lastMessage;



      /// The other user’s unread messages.
  @JsonKey(
    
    name: r'unreadCount',
    required: true,
    includeIfNull: false,
  )


  final num unreadCount;



      /// My newest message the other user has read, or null.
  @JsonKey(
    
    name: r'counterpartReadUpToMessageId',
    required: true,
    includeIfNull: true,
  )


  final String? counterpartReadUpToMessageId;



      /// I blocked the other user.
  @JsonKey(
    
    name: r'blockedByMe',
    required: true,
    includeIfNull: false,
  )


  final bool blockedByMe;



      /// The other user blocked me.
  @JsonKey(
    
    name: r'blockedMe',
    required: true,
    includeIfNull: false,
  )


  final bool blockedMe;



      /// Whether the composer is shown.
  @JsonKey(
    
    name: r'canSend',
    required: true,
    includeIfNull: false,
  )


  final bool canSend;



      /// Why the conversation is read-only (chat.md §2.1); null when it is not.
  @JsonKey(
    
    name: r'readOnlyReason',
    required: true,
    includeIfNull: true,
  unknownEnumValue: FeedConversationResponseDtoReadOnlyReasonEnum.unknownDefaultOpenApi,
  )


  final FeedConversationResponseDtoReadOnlyReasonEnum? readOnlyReason;



      /// The last message time, or `createdAt` before any.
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
    bool operator ==(Object other) => identical(this, other) || other is FeedConversationResponseDto &&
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

  factory FeedConversationResponseDto.fromJson(Map<String, dynamic> json) => _$FeedConversationResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedConversationResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The caller’s side.
enum FeedConversationResponseDtoMyRoleEnum {
    /// The caller’s side.
@JsonValue(r'buyer')
buyer(r'buyer'),
    /// The caller’s side.
@JsonValue(r'seller')
seller(r'seller'),
    /// The caller’s side.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedConversationResponseDtoMyRoleEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Why the conversation is read-only (chat.md §2.1); null when it is not.
enum FeedConversationResponseDtoReadOnlyReasonEnum {
    /// Why the conversation is read-only (chat.md §2.1); null when it is not.
@JsonValue(r'blocked_by_me')
blockedByMe(r'blocked_by_me'),
    /// Why the conversation is read-only (chat.md §2.1); null when it is not.
@JsonValue(r'blocked_me')
blockedMe(r'blocked_me'),
    /// Why the conversation is read-only (chat.md §2.1); null when it is not.
@JsonValue(r'context_unavailable')
contextUnavailable(r'context_unavailable'),
    /// Why the conversation is read-only (chat.md §2.1); null when it is not.
@JsonValue(r'counterpart_deactivated')
counterpartDeactivated(r'counterpart_deactivated'),
    /// Why the conversation is read-only (chat.md §2.1); null when it is not.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FeedConversationResponseDtoReadOnlyReasonEnum(this.value);

final String value;

@override
String toString() => value;
}


