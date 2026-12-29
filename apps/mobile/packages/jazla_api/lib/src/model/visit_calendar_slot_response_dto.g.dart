// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_calendar_slot_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitCalendarSlotResponseDto _$VisitCalendarSlotResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitCalendarSlotResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['start', 'end', 'capacity', 'booked', 'remaining'],
  );
  final val = VisitCalendarSlotResponseDto(
    start: $checkedConvert('start', (v) => v as String),
    end: $checkedConvert('end', (v) => v as String),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
    booked: $checkedConvert('booked', (v) => (v as num).toInt()),
    remaining: $checkedConvert('remaining', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$VisitCalendarSlotResponseDtoToJson(
  VisitCalendarSlotResponseDto instance,
) => <String, dynamic>{
  'start': instance.start,
  'end': instance.end,
  'capacity': instance.capacity,
  'booked': instance.booked,
  'remaining': instance.remaining,
};
