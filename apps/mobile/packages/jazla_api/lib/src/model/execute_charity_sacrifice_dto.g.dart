// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'execute_charity_sacrifice_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ExecuteCharitySacrificeDto _$ExecuteCharitySacrificeDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ExecuteCharitySacrificeDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['proofMediaIds']);
  final val = ExecuteCharitySacrificeDto(
    proofMediaIds: $checkedConvert(
      'proofMediaIds',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
    slaughteredAt: $checkedConvert('slaughteredAt', (v) => v as String?),
    distributionArea: $checkedConvert(
      'distributionArea',
      (v) => v == null
          ? null
          : LocalizedNameDto.fromJson(v as Map<String, dynamic>),
    ),
    familiesServed: $checkedConvert(
      'familiesServed',
      (v) => (v as num?)?.toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ExecuteCharitySacrificeDtoToJson(
  ExecuteCharitySacrificeDto instance,
) => <String, dynamic>{
  'proofMediaIds': instance.proofMediaIds,
  'slaughteredAt': ?instance.slaughteredAt,
  'distributionArea': ?instance.distributionArea?.toJson(),
  'familiesServed': ?instance.familiesServed,
};
