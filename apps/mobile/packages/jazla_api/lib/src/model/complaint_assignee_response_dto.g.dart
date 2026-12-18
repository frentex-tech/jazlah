// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'complaint_assignee_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ComplaintAssigneeResponseDto _$ComplaintAssigneeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ComplaintAssigneeResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = ComplaintAssigneeResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ComplaintAssigneeResponseDtoToJson(
  ComplaintAssigneeResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name};
