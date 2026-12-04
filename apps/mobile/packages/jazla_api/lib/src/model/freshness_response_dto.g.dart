// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'freshness_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FreshnessResponseDto _$FreshnessResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FreshnessResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'orderId',
      'slaughteredAt',
      'mediaIds',
      'media',
      'vetName',
      'vetStampMediaId',
      'vetStampUrl',
    ],
  );
  final val = FreshnessResponseDto(
    orderId: $checkedConvert('orderId', (v) => v as String),
    slaughteredAt: $checkedConvert(
      'slaughteredAt',
      (v) => DateTime.parse(v as String),
    ),
    mediaIds: $checkedConvert(
      'mediaIds',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
    media: $checkedConvert(
      'media',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                FreshnessMediaResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    vetName: $checkedConvert('vetName', (v) => v as String?),
    vetStampMediaId: $checkedConvert('vetStampMediaId', (v) => v as String?),
    vetStampUrl: $checkedConvert('vetStampUrl', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$FreshnessResponseDtoToJson(
  FreshnessResponseDto instance,
) => <String, dynamic>{
  'orderId': instance.orderId,
  'slaughteredAt': instance.slaughteredAt.toIso8601String(),
  'mediaIds': instance.mediaIds,
  'media': instance.media.map((e) => e.toJson()).toList(),
  'vetName': instance.vetName,
  'vetStampMediaId': instance.vetStampMediaId,
  'vetStampUrl': instance.vetStampUrl,
};
