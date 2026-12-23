// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_updated_by_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaUpdatedByResponseDto _$AdhaUpdatedByResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaUpdatedByResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = AdhaUpdatedByResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$AdhaUpdatedByResponseDtoToJson(
  AdhaUpdatedByResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name};
