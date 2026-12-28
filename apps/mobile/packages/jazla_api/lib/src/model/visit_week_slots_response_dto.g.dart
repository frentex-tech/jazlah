// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_week_slots_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitWeekSlotsResponseDto _$VisitWeekSlotsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitWeekSlotsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
  );
  final val = VisitWeekSlotsResponseDto(
    sun: $checkedConvert(
      'sun',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    mon: $checkedConvert(
      'mon',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    tue: $checkedConvert(
      'tue',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    wed: $checkedConvert(
      'wed',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    thu: $checkedConvert(
      'thu',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    fri: $checkedConvert(
      'fri',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    sat: $checkedConvert(
      'sat',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VisitWeekSlotsResponseDtoToJson(
  VisitWeekSlotsResponseDto instance,
) => <String, dynamic>{
  'sun': instance.sun.map((e) => e.toJson()).toList(),
  'mon': instance.mon.map((e) => e.toJson()).toList(),
  'tue': instance.tue.map((e) => e.toJson()).toList(),
  'wed': instance.wed.map((e) => e.toJson()).toList(),
  'thu': instance.thu.map((e) => e.toJson()).toList(),
  'fri': instance.fri.map((e) => e.toJson()).toList(),
  'sat': instance.sat.map((e) => e.toJson()).toList(),
};
