// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'audit_log_entry_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AuditLogEntryResponseDto _$AuditLogEntryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AuditLogEntryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'actor',
      'action',
      'entity',
      'ip',
      'at',
    ],
  );
  final val = AuditLogEntryResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    actor: $checkedConvert(
      'actor',
      (v) => v == null
          ? null
          : AuditActorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    action: $checkedConvert('action', (v) => v as String),
    entity: $checkedConvert(
      'entity',
      (v) => AuditEntityResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    ip: $checkedConvert('ip', (v) => v as String?),
    at: $checkedConvert('at', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AuditLogEntryResponseDtoToJson(
  AuditLogEntryResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'actor': instance.actor?.toJson(),
  'action': instance.action,
  'entity': instance.entity.toJson(),
  'ip': instance.ip,
  'at': instance.at.toIso8601String(),
};
