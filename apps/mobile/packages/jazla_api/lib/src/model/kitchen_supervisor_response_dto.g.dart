// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_supervisor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenSupervisorResponseDto _$KitchenSupervisorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenSupervisorResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['name']);
  final val = KitchenSupervisorResponseDto(
    name: $checkedConvert('name', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$KitchenSupervisorResponseDtoToJson(
  KitchenSupervisorResponseDto instance,
) => <String, dynamic>{'name': instance.name};
