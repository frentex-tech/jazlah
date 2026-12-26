// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'chat_message_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ChatMessageResponseDto _$ChatMessageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ChatMessageResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'conversationId',
      'clientMessageId',
      'senderId',
      'sentByMe',
      'type',
      'body',
      'image',
      'readAt',
      'createdAt',
    ],
  );
  final val = ChatMessageResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    conversationId: $checkedConvert('conversationId', (v) => v as String),
    clientMessageId: $checkedConvert('clientMessageId', (v) => v as String),
    senderId: $checkedConvert('senderId', (v) => v as String),
    sentByMe: $checkedConvert('sentByMe', (v) => v as bool),
    type: $checkedConvert(
      'type',
      (v) => $enumDecode(
        _$ChatMessageTypeEnumMap,
        v,
        unknownValue: ChatMessageType.unknownDefaultOpenApi,
      ),
    ),
    body: $checkedConvert('body', (v) => v as String?),
    image: $checkedConvert(
      'image',
      (v) => v == null
          ? null
          : ChatMessageImageResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    readAt: $checkedConvert(
      'readAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$ChatMessageResponseDtoToJson(
  ChatMessageResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'conversationId': instance.conversationId,
  'clientMessageId': instance.clientMessageId,
  'senderId': instance.senderId,
  'sentByMe': instance.sentByMe,
  'type': _$ChatMessageTypeEnumMap[instance.type]!,
  'body': instance.body,
  'image': instance.image?.toJson(),
  'readAt': instance.readAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$ChatMessageTypeEnumMap = {
  ChatMessageType.text: 'text',
  ChatMessageType.image: 'image',
  ChatMessageType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
