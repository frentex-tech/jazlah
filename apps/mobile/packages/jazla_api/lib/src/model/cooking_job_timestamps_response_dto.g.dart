// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_job_timestamps_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingJobTimestampsResponseDto _$CookingJobTimestampsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingJobTimestampsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'assignedAt',
      'meatPreparingAt',
      'meatSentAt',
      'meatReceivedAt',
      'cookingAt',
      'readyAt',
      'pickedUpAt',
      'deliveredAt',
      'cancelledAt',
    ],
  );
  final val = CookingJobTimestampsResponseDto(
    assignedAt: $checkedConvert(
      'assignedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    meatPreparingAt: $checkedConvert(
      'meatPreparingAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    meatSentAt: $checkedConvert(
      'meatSentAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    meatReceivedAt: $checkedConvert(
      'meatReceivedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    cookingAt: $checkedConvert(
      'cookingAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    readyAt: $checkedConvert(
      'readyAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    pickedUpAt: $checkedConvert(
      'pickedUpAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    deliveredAt: $checkedConvert(
      'deliveredAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    cancelledAt: $checkedConvert(
      'cancelledAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$CookingJobTimestampsResponseDtoToJson(
  CookingJobTimestampsResponseDto instance,
) => <String, dynamic>{
  'assignedAt': instance.assignedAt?.toIso8601String(),
  'meatPreparingAt': instance.meatPreparingAt?.toIso8601String(),
  'meatSentAt': instance.meatSentAt?.toIso8601String(),
  'meatReceivedAt': instance.meatReceivedAt?.toIso8601String(),
  'cookingAt': instance.cookingAt?.toIso8601String(),
  'readyAt': instance.readyAt?.toIso8601String(),
  'pickedUpAt': instance.pickedUpAt?.toIso8601String(),
  'deliveredAt': instance.deliveredAt?.toIso8601String(),
  'cancelledAt': instance.cancelledAt?.toIso8601String(),
};
