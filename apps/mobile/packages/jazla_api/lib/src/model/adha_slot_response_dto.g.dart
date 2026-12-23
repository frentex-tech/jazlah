// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_slot_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaSlotResponseDto _$AdhaSlotResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdhaSlotResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'start', 'end', 'capacity']);
      final val = AdhaSlotResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
        capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
      );
      return val;
    });

Map<String, dynamic> _$AdhaSlotResponseDtoToJson(
  AdhaSlotResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'start': instance.start,
  'end': instance.end,
  'capacity': instance.capacity,
};
