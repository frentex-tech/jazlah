// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart_slot_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CartSlotResponseDto _$CartSlotResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CartSlotResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'start', 'end']);
      final val = CartSlotResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        start: $checkedConvert('start', (v) => v as String),
        end: $checkedConvert('end', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$CartSlotResponseDtoToJson(
  CartSlotResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'start': instance.start,
  'end': instance.end,
};
