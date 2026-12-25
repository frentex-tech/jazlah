// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'chat_message_image_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ChatMessageImageResponseDto _$ChatMessageImageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ChatMessageImageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['url', 'expiresAt', 'contentType']);
  final val = ChatMessageImageResponseDto(
    url: $checkedConvert('url', (v) => v as String),
    expiresAt: $checkedConvert(
      'expiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    contentType: $checkedConvert('contentType', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ChatMessageImageResponseDtoToJson(
  ChatMessageImageResponseDto instance,
) => <String, dynamic>{
  'url': instance.url,
  'expiresAt': instance.expiresAt?.toIso8601String(),
  'contentType': instance.contentType,
};
