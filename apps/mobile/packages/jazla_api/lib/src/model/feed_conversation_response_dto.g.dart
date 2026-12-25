// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_conversation_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedConversationResponseDto _$FeedConversationResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedConversationResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'context',
      'myRole',
      'counterpart',
      'lastMessage',
      'unreadCount',
      'counterpartReadUpToMessageId',
      'blockedByMe',
      'blockedMe',
      'canSend',
      'readOnlyReason',
      'lastMessageAt',
      'createdAt',
    ],
  );
  final val = FeedConversationResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    context: $checkedConvert(
      'context',
      (v) => FeedConversationContextResponseDto.fromJson(
        v as Map<String, dynamic>,
      ),
    ),
    myRole: $checkedConvert(
      'myRole',
      (v) => $enumDecode(
        _$FeedConversationResponseDtoMyRoleEnumEnumMap,
        v,
        unknownValue:
            FeedConversationResponseDtoMyRoleEnum.unknownDefaultOpenApi,
      ),
    ),
    counterpart: $checkedConvert(
      'counterpart',
      (v) => FeedConversationCounterpartResponseDto.fromJson(
        v as Map<String, dynamic>,
      ),
    ),
    lastMessage: $checkedConvert(
      'lastMessage',
      (v) => v == null
          ? null
          : FeedConversationLastMessageResponseDto.fromJson(
              v as Map<String, dynamic>,
            ),
    ),
    unreadCount: $checkedConvert('unreadCount', (v) => v as num),
    counterpartReadUpToMessageId: $checkedConvert(
      'counterpartReadUpToMessageId',
      (v) => v as String?,
    ),
    blockedByMe: $checkedConvert('blockedByMe', (v) => v as bool),
    blockedMe: $checkedConvert('blockedMe', (v) => v as bool),
    canSend: $checkedConvert('canSend', (v) => v as bool),
    readOnlyReason: $checkedConvert(
      'readOnlyReason',
      (v) => $enumDecodeNullable(
        _$FeedConversationResponseDtoReadOnlyReasonEnumEnumMap,
        v,
        unknownValue:
            FeedConversationResponseDtoReadOnlyReasonEnum.unknownDefaultOpenApi,
      ),
    ),
    lastMessageAt: $checkedConvert(
      'lastMessageAt',
      (v) => DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$FeedConversationResponseDtoToJson(
  FeedConversationResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'context': instance.context.toJson(),
  'myRole': _$FeedConversationResponseDtoMyRoleEnumEnumMap[instance.myRole]!,
  'counterpart': instance.counterpart.toJson(),
  'lastMessage': instance.lastMessage?.toJson(),
  'unreadCount': instance.unreadCount,
  'counterpartReadUpToMessageId': instance.counterpartReadUpToMessageId,
  'blockedByMe': instance.blockedByMe,
  'blockedMe': instance.blockedMe,
  'canSend': instance.canSend,
  'readOnlyReason':
      _$FeedConversationResponseDtoReadOnlyReasonEnumEnumMap[instance
          .readOnlyReason],
  'lastMessageAt': instance.lastMessageAt.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$FeedConversationResponseDtoMyRoleEnumEnumMap = {
  FeedConversationResponseDtoMyRoleEnum.buyer: 'buyer',
  FeedConversationResponseDtoMyRoleEnum.seller: 'seller',
  FeedConversationResponseDtoMyRoleEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedConversationResponseDtoReadOnlyReasonEnumEnumMap = {
  FeedConversationResponseDtoReadOnlyReasonEnum.blockedByMe: 'blocked_by_me',
  FeedConversationResponseDtoReadOnlyReasonEnum.blockedMe: 'blocked_me',
  FeedConversationResponseDtoReadOnlyReasonEnum.contextUnavailable:
      'context_unavailable',
  FeedConversationResponseDtoReadOnlyReasonEnum.counterpartDeactivated:
      'counterpart_deactivated',
  FeedConversationResponseDtoReadOnlyReasonEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
