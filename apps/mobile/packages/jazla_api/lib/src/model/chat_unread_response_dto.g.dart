// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'chat_unread_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ChatUnreadResponseDto _$ChatUnreadResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ChatUnreadResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['conversations', 'messages']);
  final val = ChatUnreadResponseDto(
    conversations: $checkedConvert('conversations', (v) => v as num),
    messages: $checkedConvert('messages', (v) => v as num),
  );
  return val;
});

Map<String, dynamic> _$ChatUnreadResponseDtoToJson(
  ChatUnreadResponseDto instance,
) => <String, dynamic>{
  'conversations': instance.conversations,
  'messages': instance.messages,
};
