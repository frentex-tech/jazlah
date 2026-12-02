// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'notification_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

NotificationResponseDto _$NotificationResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('NotificationResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'type',
      'titleAr',
      'titleEn',
      'bodyAr',
      'bodyEn',
      'data',
      'readAt',
      'createdAt',
    ],
  );
  final val = NotificationResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    type: $checkedConvert('type', (v) => v as String),
    titleAr: $checkedConvert('titleAr', (v) => v as String),
    titleEn: $checkedConvert('titleEn', (v) => v as String),
    bodyAr: $checkedConvert('bodyAr', (v) => v as String),
    bodyEn: $checkedConvert('bodyEn', (v) => v as String),
    data: $checkedConvert(
      'data',
      (v) => NotificationDataDto.fromJson(v as Map<String, dynamic>),
    ),
    readAt: $checkedConvert(
      'readAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$NotificationResponseDtoToJson(
  NotificationResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type,
  'titleAr': instance.titleAr,
  'titleEn': instance.titleEn,
  'bodyAr': instance.bodyAr,
  'bodyEn': instance.bodyEn,
  'data': instance.data.toJson(),
  'readAt': instance.readAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};
