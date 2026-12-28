// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_weekday_override_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitWeekdayOverrideResponseDto _$VisitWeekdayOverrideResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitWeekdayOverrideResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['weekday', 'closed', 'slots']);
  final val = VisitWeekdayOverrideResponseDto(
    weekday: $checkedConvert(
      'weekday',
      (v) => $enumDecode(
        _$VisitWeekdayOverrideResponseDtoWeekdayEnumEnumMap,
        v,
        unknownValue:
            VisitWeekdayOverrideResponseDtoWeekdayEnum.unknownDefaultOpenApi,
      ),
    ),
    closed: $checkedConvert('closed', (v) => v as bool),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VisitWeekdayOverrideResponseDtoToJson(
  VisitWeekdayOverrideResponseDto instance,
) => <String, dynamic>{
  'weekday':
      _$VisitWeekdayOverrideResponseDtoWeekdayEnumEnumMap[instance.weekday]!,
  'closed': instance.closed,
  'slots': instance.slots.map((e) => e.toJson()).toList(),
};

const _$VisitWeekdayOverrideResponseDtoWeekdayEnumEnumMap = {
  VisitWeekdayOverrideResponseDtoWeekdayEnum.sun: 'sun',
  VisitWeekdayOverrideResponseDtoWeekdayEnum.mon: 'mon',
  VisitWeekdayOverrideResponseDtoWeekdayEnum.tue: 'tue',
  VisitWeekdayOverrideResponseDtoWeekdayEnum.wed: 'wed',
  VisitWeekdayOverrideResponseDtoWeekdayEnum.thu: 'thu',
  VisitWeekdayOverrideResponseDtoWeekdayEnum.fri: 'fri',
  VisitWeekdayOverrideResponseDtoWeekdayEnum.sat: 'sat',
  VisitWeekdayOverrideResponseDtoWeekdayEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
