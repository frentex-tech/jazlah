// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_day_slot_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitDaySlotResponseDto _$VisitDaySlotResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitDaySlotResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['start', 'end', 'capacity', 'remaining', 'available'],
  );
  final val = VisitDaySlotResponseDto(
    start: $checkedConvert('start', (v) => v as String),
    end: $checkedConvert('end', (v) => v as String),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
    remaining: $checkedConvert('remaining', (v) => (v as num).toInt()),
    available: $checkedConvert('available', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$VisitDaySlotResponseDtoToJson(
  VisitDaySlotResponseDto instance,
) => <String, dynamic>{
  'start': instance.start,
  'end': instance.end,
  'capacity': instance.capacity,
  'remaining': instance.remaining,
  'available': instance.available,
};
