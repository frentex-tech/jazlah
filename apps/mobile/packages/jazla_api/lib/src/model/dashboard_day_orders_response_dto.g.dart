// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_day_orders_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DashboardDayOrdersResponseDto _$DashboardDayOrdersResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DashboardDayOrdersResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['date', 'orders']);
  final val = DashboardDayOrdersResponseDto(
    date: $checkedConvert('date', (v) => DateTime.parse(v as String)),
    orders: $checkedConvert('orders', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$DashboardDayOrdersResponseDtoToJson(
  DashboardDayOrdersResponseDto instance,
) => <String, dynamic>{
  'date': instance.date.toIso8601String(),
  'orders': instance.orders,
};
