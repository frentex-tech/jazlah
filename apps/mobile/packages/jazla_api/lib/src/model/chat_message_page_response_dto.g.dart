// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'chat_message_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ChatMessagePageResponseDto _$ChatMessagePageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ChatMessagePageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = ChatMessagePageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => ChatMessageResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ChatMessagePageResponseDtoToJson(
  ChatMessagePageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
