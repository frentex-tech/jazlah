// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_staff_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateStaffDto _$CreateStaffDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateStaffDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['name', 'phone', 'roleId']);
      final val = CreateStaffDto(
        name: $checkedConvert('name', (v) => v as String),
        phone: $checkedConvert('phone', (v) => v as String),
        roleId: $checkedConvert('roleId', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$CreateStaffDtoToJson(CreateStaffDto instance) =>
    <String, dynamic>{
      'name': instance.name,
      'phone': instance.phone,
      'roleId': instance.roleId,
    };
