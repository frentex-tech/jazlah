// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_staff_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateStaffDto _$CreateStaffDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateStaffDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['phone', 'name', 'roleId']);
      final val = CreateStaffDto(
        phone: $checkedConvert('phone', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        roleId: $checkedConvert('roleId', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$CreateStaffDtoToJson(CreateStaffDto instance) =>
    <String, dynamic>{
      'phone': instance.phone,
      'name': instance.name,
      'roleId': instance.roleId,
    };
