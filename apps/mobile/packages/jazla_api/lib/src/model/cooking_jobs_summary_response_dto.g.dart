// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_jobs_summary_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingJobsSummaryResponseDto _$CookingJobsSummaryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingJobsSummaryResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['days', 'date', 'kpis', 'noKitchen']);
  final val = CookingJobsSummaryResponseDto(
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map(
            (e) => CookingJobDayCountResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    kpis: $checkedConvert(
      'kpis',
      (v) => CookingJobKpisResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    noKitchen: $checkedConvert(
      'noKitchen',
      (v) =>
          CookingJobsNoKitchenResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$CookingJobsSummaryResponseDtoToJson(
  CookingJobsSummaryResponseDto instance,
) => <String, dynamic>{
  'days': instance.days.map((e) => e.toJson()).toList(),
  'date': instance.date.toIso8601String(),
  'kpis': instance.kpis.toJson(),
  'noKitchen': instance.noKitchen.toJson(),
};
