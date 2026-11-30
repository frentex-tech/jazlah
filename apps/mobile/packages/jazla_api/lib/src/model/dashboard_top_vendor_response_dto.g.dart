// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_top_vendor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DashboardTopVendorResponseDto _$DashboardTopVendorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DashboardTopVendorResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['vendorId', 'name', 'salesHalalas', 'orders'],
  );
  final val = DashboardTopVendorResponseDto(
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    salesHalalas: $checkedConvert('salesHalalas', (v) => (v as num).toInt()),
    orders: $checkedConvert('orders', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$DashboardTopVendorResponseDtoToJson(
  DashboardTopVendorResponseDto instance,
) => <String, dynamic>{
  'vendorId': instance.vendorId,
  'name': instance.name.toJson(),
  'salesHalalas': instance.salesHalalas,
  'orders': instance.orders,
};
