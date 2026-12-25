// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'conversation_last_message_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ConversationLastMessageResponseDto _$ConversationLastMessageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ConversationLastMessageResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const ['id', 'type', 'body', 'sentByMe', 'createdAt'],
  );
  final val = ConversationLastMessageResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    type: $checkedConvert(
      'type',
      (v) => $enumDecode(
        _$ChatMessageTypeEnumMap,
        v,
        unknownValue: ChatMessageType.unknownDefaultOpenApi,
      ),
    ),
    body: $checkedConvert('body', (v) => v as String?),
    sentByMe: $checkedConvert('sentByMe', (v) => v as bool),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$ConversationLastMessageResponseDtoToJson(
  ConversationLastMessageResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': _$ChatMessageTypeEnumMap[instance.type]!,
  'body': instance.body,
  'sentByMe': instance.sentByMe,
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$ChatMessageTypeEnumMap = {
  ChatMessageType.text: 'text',
  ChatMessageType.image: 'image',
  ChatMessageType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
