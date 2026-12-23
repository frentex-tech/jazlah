// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_vendor_slot_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaVendorSlotResponseDto _$AdhaVendorSlotResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaVendorSlotResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'start',
      'end',
      'capacity',
      'remaining',
      'isAvailable',
    ],
  );
  final val = AdhaVendorSlotResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    start: $checkedConvert('start', (v) => v as String),
    end: $checkedConvert('end', (v) => v as String),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
    remaining: $checkedConvert('remaining', (v) => (v as num).toInt()),
    isAvailable: $checkedConvert('isAvailable', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$AdhaVendorSlotResponseDtoToJson(
  AdhaVendorSlotResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'start': instance.start,
  'end': instance.end,
  'capacity': instance.capacity,
  'remaining': instance.remaining,
  'isAvailable': instance.isAvailable,
};
