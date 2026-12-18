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
      'actorId',
      'actorName',
      'action',
      'entity',
      'entityId',
      'metadata',
      'createdAt',
    ],
  );
  final val = AuditLogEntryResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    actorId: $checkedConvert('actorId', (v) => v),
    actorName: $checkedConvert('actorName', (v) => v as String?),
    action: $checkedConvert('action', (v) => v as String),
    entity: $checkedConvert('entity', (v) => v as String),
    entityId: $checkedConvert('entityId', (v) => v as String),
    metadata: $checkedConvert(
      'metadata',
      (v) => Map<String, String>.from(v as Map),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AuditLogEntryResponseDtoToJson(
  AuditLogEntryResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'actorId': instance.actorId,
  'actorName': instance.actorName,
  'action': instance.action,
  'entity': instance.entity,
  'entityId': instance.entityId,
  'metadata': instance.metadata,
  'createdAt': instance.createdAt.toIso8601String(),
};
