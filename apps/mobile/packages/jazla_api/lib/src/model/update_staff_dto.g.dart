// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_staff_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateStaffDto _$UpdateStaffDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('UpdateStaffDto', json, ($checkedConvert) {
      final val = UpdateStaffDto(
        name: $checkedConvert('name', (v) => v as String?),
        roleId: $checkedConvert('roleId', (v) => v as String?),
        isActive: $checkedConvert('isActive', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$UpdateStaffDtoToJson(UpdateStaffDto instance) =>
    <String, dynamic>{
      'name': ?instance.name,
      'roleId': ?instance.roleId,
      'isActive': ?instance.isActive,
    };
