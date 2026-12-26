// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'moderation_user_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ModerationUserResponseDto _$ModerationUserResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ModerationUserResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = ModerationUserResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ModerationUserResponseDtoToJson(
  ModerationUserResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name};
