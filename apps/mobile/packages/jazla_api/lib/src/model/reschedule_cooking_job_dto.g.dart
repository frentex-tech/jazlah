// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reschedule_cooking_job_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RescheduleCookingJobDto _$RescheduleCookingJobDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RescheduleCookingJobDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['date']);
  final val = RescheduleCookingJobDto(
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    slotId: $checkedConvert('slotId', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$RescheduleCookingJobDtoToJson(
  RescheduleCookingJobDto instance,
) => <String, dynamic>{
  'date': instance.date.toIso8601String(),
  'slotId': ?instance.slotId,
};
