// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_job_kpis_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingJobKpisResponseDto _$CookingJobKpisResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingJobKpisResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'unassigned',
      'meatPreparing',
      'atKitchen',
      'readyForPickup',
    ],
  );
  final val = CookingJobKpisResponseDto(
    unassigned: $checkedConvert('unassigned', (v) => (v as num).toInt()),
    meatPreparing: $checkedConvert('meatPreparing', (v) => (v as num).toInt()),
    atKitchen: $checkedConvert('atKitchen', (v) => (v as num).toInt()),
    readyForPickup: $checkedConvert(
      'readyForPickup',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CookingJobKpisResponseDtoToJson(
  CookingJobKpisResponseDto instance,
) => <String, dynamic>{
  'unassigned': instance.unassigned,
  'meatPreparing': instance.meatPreparing,
  'atKitchen': instance.atKitchen,
  'readyForPickup': instance.readyForPickup,
};
