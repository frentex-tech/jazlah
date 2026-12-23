// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_occasion_staff_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOccasionStaffResponseDto _$AdminOccasionStaffResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminOccasionStaffResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = AdminOccasionStaffResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AdminOccasionStaffResponseDtoToJson(
  AdminOccasionStaffResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name};
