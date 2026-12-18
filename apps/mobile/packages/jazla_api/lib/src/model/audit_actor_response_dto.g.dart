// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'audit_actor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AuditActorResponseDto _$AuditActorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AuditActorResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = AuditActorResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AuditActorResponseDtoToJson(
  AuditActorResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name};
