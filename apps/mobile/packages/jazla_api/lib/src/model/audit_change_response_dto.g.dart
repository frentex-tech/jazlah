// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'audit_change_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AuditChangeResponseDto _$AuditChangeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AuditChangeResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['key', 'label', 'value']);
  final val = AuditChangeResponseDto(
    key: $checkedConvert('key', (v) => v as String),
    label: $checkedConvert('label', (v) => v as String),
    value: $checkedConvert('value', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AuditChangeResponseDtoToJson(
  AuditChangeResponseDto instance,
) => <String, dynamic>{
  'key': instance.key,
  'label': instance.label,
  'value': instance.value,
};
