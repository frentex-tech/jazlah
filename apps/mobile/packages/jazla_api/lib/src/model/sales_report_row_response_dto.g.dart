// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sales_report_row_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SalesReportRowResponseDto _$SalesReportRowResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('SalesReportRowResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'key',
      'vendorName',
      'orders',
      'salesHalalas',
      'commissionHalalas',
    ],
  );
  final val = SalesReportRowResponseDto(
    key: $checkedConvert('key', (v) => v as String),
    vendorName: $checkedConvert(
      'vendorName',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    orders: $checkedConvert('orders', (v) => (v as num).toInt()),
    salesHalalas: $checkedConvert('salesHalalas', (v) => (v as num).toInt()),
    commissionHalalas: $checkedConvert(
      'commissionHalalas',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$SalesReportRowResponseDtoToJson(
  SalesReportRowResponseDto instance,
) => <String, dynamic>{
  'key': instance.key,
  'vendorName': instance.vendorName?.toJson(),
  'orders': instance.orders,
  'salesHalalas': instance.salesHalalas,
  'commissionHalalas': instance.commissionHalalas,
};
