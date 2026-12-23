// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_adha_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderAdhaResponseDto _$OrderAdhaResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OrderAdhaResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['slotId', 'slotStart', 'slotEnd', 'cancelUntil'],
  );
  final val = OrderAdhaResponseDto(
    slotId: $checkedConvert('slotId', (v) => v as String),
    slotStart: $checkedConvert('slotStart', (v) => v as String),
    slotEnd: $checkedConvert('slotEnd', (v) => v as String),
    cancelUntil: $checkedConvert(
      'cancelUntil',
      (v) => DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$OrderAdhaResponseDtoToJson(
  OrderAdhaResponseDto instance,
) => <String, dynamic>{
  'slotId': instance.slotId,
  'slotStart': instance.slotStart,
  'slotEnd': instance.slotEnd,
  'cancelUntil': instance.cancelUntil.toIso8601String(),
};
