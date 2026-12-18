// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'audit_log_entry_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AuditLogEntryDetailResponseDto _$AuditLogEntryDetailResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AuditLogEntryDetailResponseDto', json, ($checkedConvert) {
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
      'before',
      'after',
    ],
  );
  final val = AuditLogEntryDetailResponseDto(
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
    before: $checkedConvert(
      'before',
      (v) => (v as List<dynamic>?)
          ?.map(
            (e) => AuditChangeResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    after: $checkedConvert(
      'after',
      (v) => (v as List<dynamic>?)
          ?.map(
            (e) => AuditChangeResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AuditLogEntryDetailResponseDtoToJson(
  AuditLogEntryDetailResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'actor': instance.actor?.toJson(),
  'action': instance.action,
  'entity': instance.entity.toJson(),
  'ip': instance.ip,
  'at': instance.at.toIso8601String(),
  'before': instance.before?.map((e) => e.toJson()).toList(),
  'after': instance.after?.map((e) => e.toJson()).toList(),
};
