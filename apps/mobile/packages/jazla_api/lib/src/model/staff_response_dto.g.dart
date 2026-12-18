// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'staff_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StaffResponseDto _$StaffResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('StaffResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'name',
          'phone',
          'role',
          'lastSignInAt',
          'isActive',
        ],
      );
      final val = StaffResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
        phone: $checkedConvert('phone', (v) => v as String),
        role: $checkedConvert(
          'role',
          (v) => StaffRoleResponseDto.fromJson(v as Map<String, dynamic>),
        ),
        lastSignInAt: $checkedConvert(
          'lastSignInAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        isActive: $checkedConvert('isActive', (v) => v as bool),
      );
      return val;
    });

Map<String, dynamic> _$StaffResponseDtoToJson(StaffResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'phone': instance.phone,
      'role': instance.role.toJson(),
      'lastSignInAt': instance.lastSignInAt?.toIso8601String(),
      'isActive': instance.isActive,
    };
