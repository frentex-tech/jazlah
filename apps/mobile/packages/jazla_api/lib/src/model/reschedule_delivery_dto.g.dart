// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reschedule_delivery_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RescheduleDeliveryDto _$RescheduleDeliveryDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RescheduleDeliveryDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['date']);
  final val = RescheduleDeliveryDto(
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    slotId: $checkedConvert('slotId', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$RescheduleDeliveryDtoToJson(
  RescheduleDeliveryDto instance,
) => <String, dynamic>{
  'date': instance.date.toIso8601String(),
  'slotId': ?instance.slotId,
};
