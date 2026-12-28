// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_slot_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitSlotDto _$VisitSlotDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('VisitSlotDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['start', 'end', 'capacity']);
      final val = VisitSlotDto(
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
        capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$VisitSlotDtoToJson(VisitSlotDto instance) =>
    <String, dynamic>{
      'start': instance.start,
      'end': instance.end,
      'capacity': instance.capacity,
    };
