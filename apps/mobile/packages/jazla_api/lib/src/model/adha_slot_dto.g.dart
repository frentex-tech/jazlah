// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_slot_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaSlotDto _$AdhaSlotDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdhaSlotDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['start', 'end', 'capacity']);
      final val = AdhaSlotDto(
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
        capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$AdhaSlotDtoToJson(AdhaSlotDto instance) =>
    <String, dynamic>{
      'start': instance.start,
      'end': instance.end,
      'capacity': instance.capacity,
    };
