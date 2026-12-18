// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'staff_role_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StaffRoleResponseDto _$StaffRoleResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StaffRoleResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = StaffRoleResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$StaffRoleResponseDtoToJson(
  StaffRoleResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name.toJson()};
