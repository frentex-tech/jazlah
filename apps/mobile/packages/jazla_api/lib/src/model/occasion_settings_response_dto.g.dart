// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_settings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionSettingsResponseDto _$OccasionSettingsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionSettingsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'depositPct',
      'reviewThresholdCarcasses',
      'reviewThresholdHalalas',
      'balanceDueDaysBefore',
      'quoteValidityHours',
      'carcassesPerDay',
      'arrivalWindows',
      'productIds',
    ],
  );
  final val = OccasionSettingsResponseDto(
    depositPct: $checkedConvert('depositPct', (v) => (v as num).toInt()),
    reviewThresholdCarcasses: $checkedConvert(
      'reviewThresholdCarcasses',
      (v) => (v as num).toInt(),
    ),
    reviewThresholdHalalas: $checkedConvert(
      'reviewThresholdHalalas',
      (v) => (v as num).toInt(),
    ),
    balanceDueDaysBefore: $checkedConvert(
      'balanceDueDaysBefore',
      (v) => (v as num).toInt(),
    ),
    quoteValidityHours: $checkedConvert(
      'quoteValidityHours',
      (v) => (v as num).toInt(),
    ),
    carcassesPerDay: $checkedConvert(
      'carcassesPerDay',
      (v) => (v as num).toInt(),
    ),
    arrivalWindows: $checkedConvert(
      'arrivalWindows',
      (v) => (v as List<dynamic>)
          .map((e) => TimeWindowDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    productIds: $checkedConvert(
      'productIds',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionSettingsResponseDtoToJson(
  OccasionSettingsResponseDto instance,
) => <String, dynamic>{
  'depositPct': instance.depositPct,
  'reviewThresholdCarcasses': instance.reviewThresholdCarcasses,
  'reviewThresholdHalalas': instance.reviewThresholdHalalas,
  'balanceDueDaysBefore': instance.balanceDueDaysBefore,
  'quoteValidityHours': instance.quoteValidityHours,
  'carcassesPerDay': instance.carcassesPerDay,
  'arrivalWindows': instance.arrivalWindows.map((e) => e.toJson()).toList(),
  'productIds': instance.productIds,
};
