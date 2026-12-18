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
          'isActive',
          'lastSignInAt',
          'createdAt',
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
        isActive: $checkedConvert('isActive', (v) => v as bool),
        lastSignInAt: $checkedConvert(
          'lastSignInAt',
          (v) => v == null ? null : DateTime.parse(v as String),
        ),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$StaffResponseDtoToJson(StaffResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'phone': instance.phone,
      'role': instance.role.toJson(),
      'isActive': instance.isActive,
      'lastSignInAt': instance.lastSignInAt?.toIso8601String(),
      'createdAt': instance.createdAt.toIso8601String(),
    };
