// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_visit_overrides_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorVisitOverridesResponseDto _$VendorVisitOverridesResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorVisitOverridesResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['weekdays', 'dates', 'defaults']);
  final val = VendorVisitOverridesResponseDto(
    weekdays: $checkedConvert(
      'weekdays',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VisitWeekdayOverrideResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    dates: $checkedConvert(
      'dates',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VisitDateOverrideResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    defaults: $checkedConvert(
      'defaults',
      (v) => VisitWeekSlotsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorVisitOverridesResponseDtoToJson(
  VendorVisitOverridesResponseDto instance,
) => <String, dynamic>{
  'weekdays': instance.weekdays.map((e) => e.toJson()).toList(),
  'dates': instance.dates.map((e) => e.toJson()).toList(),
  'defaults': instance.defaults.toJson(),
};
