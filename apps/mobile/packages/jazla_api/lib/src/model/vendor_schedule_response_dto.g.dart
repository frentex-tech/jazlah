// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_schedule_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorScheduleResponseDto _$VendorScheduleResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorScheduleResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'closedWeekdays',
      'ordersPerDay',
      'maxOrdersPerDay',
      'days',
    ],
  );
  final val = VendorScheduleResponseDto(
    closedWeekdays: $checkedConvert(
      'closedWeekdays',
      (v) => (v as List<dynamic>).map((e) => (e as num).toInt()).toList(),
    ),
    ordersPerDay: $checkedConvert('ordersPerDay', (v) => (v as num?)?.toInt()),
    maxOrdersPerDay: $checkedConvert(
      'maxOrdersPerDay',
      (v) => (v as num).toInt(),
    ),
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VendorScheduleDayResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorScheduleResponseDtoToJson(
  VendorScheduleResponseDto instance,
) => <String, dynamic>{
  'closedWeekdays': instance.closedWeekdays,
  'ordersPerDay': instance.ordersPerDay,
  'maxOrdersPerDay': instance.maxOrdersPerDay,
  'days': instance.days.map((e) => e.toJson()).toList(),
};
