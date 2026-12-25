// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_conversation_last_message_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedConversationLastMessageResponseDto
_$FeedConversationLastMessageResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FeedConversationLastMessageResponseDto', json, (
      $checkedConvert,
    ) {
      $checkKeys(
        json,
        requiredKeys: const ['id', 'type', 'body', 'sentByMe', 'createdAt'],
      );
      final val = FeedConversationLastMessageResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(
            _$FeedConversationLastMessageResponseDtoTypeEnumEnumMap,
            v,
            unknownValue: FeedConversationLastMessageResponseDtoTypeEnum
                .unknownDefaultOpenApi,
          ),
        ),
        body: $checkedConvert('body', (v) => v as String?),
        sentByMe: $checkedConvert('sentByMe', (v) => v as bool),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$FeedConversationLastMessageResponseDtoToJson(
  FeedConversationLastMessageResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type':
      _$FeedConversationLastMessageResponseDtoTypeEnumEnumMap[instance.type]!,
  'body': instance.body,
  'sentByMe': instance.sentByMe,
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$FeedConversationLastMessageResponseDtoTypeEnumEnumMap = {
  FeedConversationLastMessageResponseDtoTypeEnum.text: 'text',
  FeedConversationLastMessageResponseDtoTypeEnum.image: 'image',
  FeedConversationLastMessageResponseDtoTypeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
