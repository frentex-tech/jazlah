// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_availability_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionAvailabilityResponseDto _$OccasionAvailabilityResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionAvailabilityResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'covered',
      'earliestDate',
      'days',
      'arrivalWindows',
      'pickupPoint',
    ],
  );
  final val = OccasionAvailabilityResponseDto(
    covered: $checkedConvert('covered', (v) => v as bool),
    earliestDate: $checkedConvert('earliestDate', (v) => v as String?),
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionDayResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    arrivalWindows: $checkedConvert(
      'arrivalWindows',
      (v) => (v as List<dynamic>)
          .map((e) => TimeWindowDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    pickupPoint: $checkedConvert(
      'pickupPoint',
      (v) => v == null
          ? null
          : OccasionPickupPointResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionAvailabilityResponseDtoToJson(
  OccasionAvailabilityResponseDto instance,
) => <String, dynamic>{
  'covered': instance.covered,
  'earliestDate': instance.earliestDate,
  'days': instance.days.map((e) => e.toJson()).toList(),
  'arrivalWindows': instance.arrivalWindows.map((e) => e.toJson()).toList(),
  'pickupPoint': instance.pickupPoint?.toJson(),
};
