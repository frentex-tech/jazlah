// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_stats_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharityStatsResponseDto _$CharityStatsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharityStatsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'month',
      'sharesCount',
      'sacrificesExecuted',
      'familiesServed',
    ],
  );
  final val = CharityStatsResponseDto(
    month: $checkedConvert('month', (v) => v as String),
    sharesCount: $checkedConvert('sharesCount', (v) => (v as num).toInt()),
    sacrificesExecuted: $checkedConvert(
      'sacrificesExecuted',
      (v) => (v as num).toInt(),
    ),
    familiesServed: $checkedConvert(
      'familiesServed',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CharityStatsResponseDtoToJson(
  CharityStatsResponseDto instance,
) => <String, dynamic>{
  'month': instance.month,
  'sharesCount': instance.sharesCount,
  'sacrificesExecuted': instance.sacrificesExecuted,
  'familiesServed': instance.familiesServed,
};
