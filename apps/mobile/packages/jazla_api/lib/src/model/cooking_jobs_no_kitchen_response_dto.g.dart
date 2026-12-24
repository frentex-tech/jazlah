// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_jobs_no_kitchen_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingJobsNoKitchenResponseDto _$CookingJobsNoKitchenResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingJobsNoKitchenResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['count', 'assignBy']);
  final val = CookingJobsNoKitchenResponseDto(
    count: $checkedConvert('count', (v) => (v as num).toInt()),
    assignBy: $checkedConvert(
      'assignBy',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$CookingJobsNoKitchenResponseDtoToJson(
  CookingJobsNoKitchenResponseDto instance,
) => <String, dynamic>{
  'count': instance.count,
  'assignBy': instance.assignBy?.toIso8601String(),
};
