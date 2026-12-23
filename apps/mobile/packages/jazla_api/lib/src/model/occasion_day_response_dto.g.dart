// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionDayResponseDto _$OccasionDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionDayResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['date', 'status', 'remaining']);
  final val = OccasionDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$OccasionDayStatusEnumMap,
        v,
        unknownValue: OccasionDayStatus.unknownDefaultOpenApi,
      ),
    ),
    remaining: $checkedConvert('remaining', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$OccasionDayResponseDtoToJson(
  OccasionDayResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'status': _$OccasionDayStatusEnumMap[instance.status]!,
  'remaining': instance.remaining,
};

const _$OccasionDayStatusEnumMap = {
  OccasionDayStatus.available: 'available',
  OccasionDayStatus.full: 'full',
  OccasionDayStatus.closed: 'closed',
  OccasionDayStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
