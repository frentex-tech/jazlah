// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'staff_role_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StaffRoleResponseDto _$StaffRoleResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StaffRoleResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'isOwner']);
  final val = StaffRoleResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String),
    isOwner: $checkedConvert('isOwner', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$StaffRoleResponseDtoToJson(
  StaffRoleResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'isOwner': instance.isOwner,
};
