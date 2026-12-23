// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cook_availability_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookAvailabilityResponseDto _$CookAvailabilityResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookAvailabilityResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['earliestDate', 'sameDayCutoff']);
  final val = CookAvailabilityResponseDto(
    earliestDate: $checkedConvert(
      'earliestDate',
      (v) => DateTime.parse(v as String),
    ),
    sameDayCutoff: $checkedConvert('sameDayCutoff', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CookAvailabilityResponseDtoToJson(
  CookAvailabilityResponseDto instance,
) => <String, dynamic>{
  'earliestDate': instance.earliestDate.toIso8601String(),
  'sameDayCutoff': instance.sameDayCutoff,
};
