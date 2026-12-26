// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'conversation_counterpart_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ConversationCounterpartResponseDto _$ConversationCounterpartResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ConversationCounterpartResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['userId', 'name']);
  final val = ConversationCounterpartResponseDto(
    userId: $checkedConvert('userId', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ConversationCounterpartResponseDtoToJson(
  ConversationCounterpartResponseDto instance,
) => <String, dynamic>{'userId': instance.userId, 'name': instance.name};
