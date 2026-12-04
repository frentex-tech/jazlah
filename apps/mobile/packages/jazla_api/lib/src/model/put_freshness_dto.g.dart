// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'put_freshness_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PutFreshnessDto _$PutFreshnessDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PutFreshnessDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['slaughteredAt', 'mediaIds']);
      final val = PutFreshnessDto(
        slaughteredAt: $checkedConvert(
          'slaughteredAt',
          (v) => DateTime.parse(v as String),
        ),
        mediaIds: $checkedConvert(
          'mediaIds',
          (v) => (v as List<dynamic>).map((e) => e as String).toSet(),
        ),
        vetName: $checkedConvert('vetName', (v) => v as String?),
        vetStampMediaId: $checkedConvert(
          'vetStampMediaId',
          (v) => v as String?,
        ),
      );
      return val;
    });

Map<String, dynamic> _$PutFreshnessDtoToJson(PutFreshnessDto instance) =>
    <String, dynamic>{
      'slaughteredAt': instance.slaughteredAt.toIso8601String(),
      'mediaIds': instance.mediaIds.toList(),
      'vetName': ?instance.vetName,
      'vetStampMediaId': ?instance.vetStampMediaId,
    };
