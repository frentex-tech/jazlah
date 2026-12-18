// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'audit_entity_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AuditEntityResponseDto _$AuditEntityResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AuditEntityResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['type', 'id', 'label']);
  final val = AuditEntityResponseDto(
    type: $checkedConvert('type', (v) => v as String),
    id: $checkedConvert('id', (v) => v as String),
    label: $checkedConvert('label', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AuditEntityResponseDtoToJson(
  AuditEntityResponseDto instance,
) => <String, dynamic>{
  'type': instance.type,
  'id': instance.id,
  'label': instance.label,
};
