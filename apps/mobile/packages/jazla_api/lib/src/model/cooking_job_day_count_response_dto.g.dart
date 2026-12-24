// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_job_day_count_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingJobDayCountResponseDto _$CookingJobDayCountResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingJobDayCountResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['date', 'count']);
  final val = CookingJobDayCountResponseDto(
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    count: $checkedConvert('count', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$CookingJobDayCountResponseDtoToJson(
  CookingJobDayCountResponseDto instance,
) => <String, dynamic>{
  'date': instance.date.toIso8601String(),
  'count': instance.count,
};
