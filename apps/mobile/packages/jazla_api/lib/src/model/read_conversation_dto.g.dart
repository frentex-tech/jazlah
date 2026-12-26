// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'read_conversation_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReadConversationDto _$ReadConversationDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ReadConversationDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['upToMessageId']);
      final val = ReadConversationDto(
        upToMessageId: $checkedConvert('upToMessageId', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$ReadConversationDtoToJson(
  ReadConversationDto instance,
) => <String, dynamic>{'upToMessageId': instance.upToMessageId};
