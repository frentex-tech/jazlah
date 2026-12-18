// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_top_product_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DashboardTopProductResponseDto _$DashboardTopProductResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DashboardTopProductResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['productId', 'name', 'quantity', 'netSalesHalalas'],
  );
  final val = DashboardTopProductResponseDto(
    productId: $checkedConvert('productId', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    quantity: $checkedConvert('quantity', (v) => (v as num).toInt()),
    netSalesHalalas: $checkedConvert(
      'netSalesHalalas',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$DashboardTopProductResponseDtoToJson(
  DashboardTopProductResponseDto instance,
) => <String, dynamic>{
  'productId': instance.productId,
  'name': instance.name.toJson(),
  'quantity': instance.quantity,
  'netSalesHalalas': instance.netSalesHalalas,
};
