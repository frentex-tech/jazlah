// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_slot_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitSlotResponseDto _$VisitSlotResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitSlotResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['start', 'end', 'capacity']);
  final val = VisitSlotResponseDto(
    start: $checkedConvert('start', (v) => v as String),
    end: $checkedConvert('end', (v) => v as String),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$VisitSlotResponseDtoToJson(
  VisitSlotResponseDto instance,
) => <String, dynamic>{
  'start': instance.start,
  'end': instance.end,
  'capacity': instance.capacity,
};
