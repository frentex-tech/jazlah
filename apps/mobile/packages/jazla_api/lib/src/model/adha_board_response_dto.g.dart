// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_board_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaBoardResponseDto _$AdhaBoardResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaBoardResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'hijriYear',
      'phase',
      'thresholds',
      'vendorCount',
      'days',
    ],
  );
  final val = AdhaBoardResponseDto(
    hijriYear: $checkedConvert('hijriYear', (v) => (v as num).toInt()),
    phase: $checkedConvert(
      'phase',
      (v) => $enumDecode(
        _$AdhaBoardResponseDtoPhaseEnumEnumMap,
        v,
        unknownValue: AdhaBoardResponseDtoPhaseEnum.unknownDefaultOpenApi,
      ),
    ),
    thresholds: $checkedConvert(
      'thresholds',
      (v) => AdhaBoardThresholdsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    vendorCount: $checkedConvert('vendorCount', (v) => (v as num).toInt()),
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AdhaBoardDayResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdhaBoardResponseDtoToJson(
  AdhaBoardResponseDto instance,
) => <String, dynamic>{
  'hijriYear': instance.hijriYear,
  'phase': _$AdhaBoardResponseDtoPhaseEnumEnumMap[instance.phase]!,
  'thresholds': instance.thresholds.toJson(),
  'vendorCount': instance.vendorCount,
  'days': instance.days.map((e) => e.toJson()).toList(),
};

const _$AdhaBoardResponseDtoPhaseEnumEnumMap = {
  AdhaBoardResponseDtoPhaseEnum.closed: 'closed',
  AdhaBoardResponseDtoPhaseEnum.early: 'early',
  AdhaBoardResponseDtoPhaseEnum.direct: 'direct',
  AdhaBoardResponseDtoPhaseEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
