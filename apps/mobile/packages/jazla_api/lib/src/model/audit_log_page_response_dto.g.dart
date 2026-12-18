// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'audit_log_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AuditLogPageResponseDto _$AuditLogPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AuditLogPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = AuditLogPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AuditLogEntryResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AuditLogPageResponseDtoToJson(
  AuditLogPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
