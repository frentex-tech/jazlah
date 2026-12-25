// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'set_vendor_schedule_day_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SetVendorScheduleDayDto _$SetVendorScheduleDayDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('SetVendorScheduleDayDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['isOpen']);
  final val = SetVendorScheduleDayDto(
    isOpen: $checkedConvert('isOpen', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$SetVendorScheduleDayDtoToJson(
  SetVendorScheduleDayDto instance,
) => <String, dynamic>{'isOpen': instance.isOpen};
