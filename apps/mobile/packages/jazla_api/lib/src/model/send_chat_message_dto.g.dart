// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'send_chat_message_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SendChatMessageDto _$SendChatMessageDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('SendChatMessageDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['clientMessageId', 'type']);
      final val = SendChatMessageDto(
        clientMessageId: $checkedConvert('clientMessageId', (v) => v as String),
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(
            _$ChatMessageTypeEnumMap,
            v,
            unknownValue: ChatMessageType.unknownDefaultOpenApi,
          ),
        ),
        body: $checkedConvert('body', (v) => v as String?),
        mediaId: $checkedConvert('mediaId', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$SendChatMessageDtoToJson(SendChatMessageDto instance) =>
    <String, dynamic>{
      'clientMessageId': instance.clientMessageId,
      'type': _$ChatMessageTypeEnumMap[instance.type]!,
      'body': ?instance.body,
      'mediaId': ?instance.mediaId,
    };

const _$ChatMessageTypeEnumMap = {
  ChatMessageType.text: 'text',
  ChatMessageType.image: 'image',
  ChatMessageType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
