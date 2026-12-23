// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_job_candidate_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingJobCandidateResponseDto _$CookingJobCandidateResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingJobCandidateResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'kitchenId',
      'name',
      'status',
      'remaining',
      'servesZone',
      'cooksDishes',
      'distanceKm',
      'available',
    ],
  );
  final val = CookingJobCandidateResponseDto(
    kitchenId: $checkedConvert('kitchenId', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$KitchenStatusEnumMap,
        v,
        unknownValue: KitchenStatus.unknownDefaultOpenApi,
      ),
    ),
    remaining: $checkedConvert('remaining', (v) => (v as num).toInt()),
    servesZone: $checkedConvert('servesZone', (v) => v as bool),
    cooksDishes: $checkedConvert('cooksDishes', (v) => v as bool),
    distanceKm: $checkedConvert('distanceKm', (v) => v as num?),
    available: $checkedConvert('available', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$CookingJobCandidateResponseDtoToJson(
  CookingJobCandidateResponseDto instance,
) => <String, dynamic>{
  'kitchenId': instance.kitchenId,
  'name': instance.name.toJson(),
  'status': _$KitchenStatusEnumMap[instance.status]!,
  'remaining': instance.remaining,
  'servesZone': instance.servesZone,
  'cooksDishes': instance.cooksDishes,
  'distanceKm': instance.distanceKm,
  'available': instance.available,
};

const _$KitchenStatusEnumMap = {
  KitchenStatus.active: 'active',
  KitchenStatus.paused: 'paused',
  KitchenStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
