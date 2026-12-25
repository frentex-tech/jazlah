// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'set_vendor_schedule_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SetVendorScheduleDto _$SetVendorScheduleDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('SetVendorScheduleDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['closedWeekdays', 'ordersPerDay']);
  final val = SetVendorScheduleDto(
    closedWeekdays: $checkedConvert(
      'closedWeekdays',
      (v) => (v as List<dynamic>).map((e) => (e as num).toInt()).toList(),
    ),
    ordersPerDay: $checkedConvert('ordersPerDay', (v) => (v as num?)?.toInt()),
  );
  return val;
});

Map<String, dynamic> _$SetVendorScheduleDtoToJson(
  SetVendorScheduleDto instance,
) => <String, dynamic>{
  'closedWeekdays': instance.closedWeekdays,
  'ordersPerDay': instance.ordersPerDay,
};
