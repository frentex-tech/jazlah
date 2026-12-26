// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'conversation_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ConversationResponseDto _$ConversationResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ConversationResponseDto', json, ($checkedConvert) {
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
  final val = ConversationResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    context: $checkedConvert(
      'context',
      (v) => ConversationContextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    myRole: $checkedConvert(
      'myRole',
      (v) => $enumDecode(
        _$ChatRoleEnumMap,
        v,
        unknownValue: ChatRole.unknownDefaultOpenApi,
      ),
    ),
    counterpart: $checkedConvert(
      'counterpart',
      (v) => ConversationCounterpartResponseDto.fromJson(
        v as Map<String, dynamic>,
      ),
    ),
    lastMessage: $checkedConvert(
      'lastMessage',
      (v) => v == null
          ? null
          : ConversationLastMessageResponseDto.fromJson(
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
        _$ConversationReadOnlyReasonEnumMap,
        v,
        unknownValue: ConversationReadOnlyReason.unknownDefaultOpenApi,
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

Map<String, dynamic> _$ConversationResponseDtoToJson(
  ConversationResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'context': instance.context.toJson(),
  'myRole': _$ChatRoleEnumMap[instance.myRole]!,
  'counterpart': instance.counterpart.toJson(),
  'lastMessage': instance.lastMessage?.toJson(),
  'unreadCount': instance.unreadCount,
  'counterpartReadUpToMessageId': instance.counterpartReadUpToMessageId,
  'blockedByMe': instance.blockedByMe,
  'blockedMe': instance.blockedMe,
  'canSend': instance.canSend,
  'readOnlyReason':
      _$ConversationReadOnlyReasonEnumMap[instance.readOnlyReason],
  'lastMessageAt': instance.lastMessageAt.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$ChatRoleEnumMap = {
  ChatRole.buyer: 'buyer',
  ChatRole.seller: 'seller',
  ChatRole.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$ConversationReadOnlyReasonEnumMap = {
  ConversationReadOnlyReason.blockedByMe: 'blocked_by_me',
  ConversationReadOnlyReason.feedBanned: 'feed_banned',
  ConversationReadOnlyReason.blockedMe: 'blocked_me',
  ConversationReadOnlyReason.counterpartDeactivated: 'counterpart_deactivated',
  ConversationReadOnlyReason.contextUnavailable: 'context_unavailable',
  ConversationReadOnlyReason.unknownDefaultOpenApi: 'unknown_default_open_api',
};
