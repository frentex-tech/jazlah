// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_dashboard_kpis_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminDashboardKpisResponseDto _$AdminDashboardKpisResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminDashboardKpisResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'from',
      'to',
      'ordersCount',
      'grossSalesHalalas',
      'refundsHalalas',
      'netSalesHalalas',
      'averageOrderValueHalalas',
      'newCustomers',
      'codOrdersCount',
      'codSalesHalalas',
      'topProducts',
    ],
  );
  final val = AdminDashboardKpisResponseDto(
    from: $checkedConvert('from', (v) => DateTime.parse(v as String)),
    to: $checkedConvert('to', (v) => DateTime.parse(v as String)),
    ordersCount: $checkedConvert('ordersCount', (v) => (v as num).toInt()),
    grossSalesHalalas: $checkedConvert(
      'grossSalesHalalas',
      (v) => (v as num).toInt(),
    ),
    refundsHalalas: $checkedConvert(
      'refundsHalalas',
      (v) => (v as num).toInt(),
    ),
    netSalesHalalas: $checkedConvert(
      'netSalesHalalas',
      (v) => (v as num).toInt(),
    ),
    averageOrderValueHalalas: $checkedConvert(
      'averageOrderValueHalalas',
      (v) => (v as num).toInt(),
    ),
    newCustomers: $checkedConvert('newCustomers', (v) => (v as num).toInt()),
    codOrdersCount: $checkedConvert(
      'codOrdersCount',
      (v) => (v as num).toInt(),
    ),
    codSalesHalalas: $checkedConvert(
      'codSalesHalalas',
      (v) => (v as num).toInt(),
    ),
    topProducts: $checkedConvert(
      'topProducts',
      (v) => (v as List<dynamic>)
          .map(
            (e) => DashboardTopProductResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminDashboardKpisResponseDtoToJson(
  AdminDashboardKpisResponseDto instance,
) => <String, dynamic>{
  'from': instance.from.toIso8601String(),
  'to': instance.to.toIso8601String(),
  'ordersCount': instance.ordersCount,
  'grossSalesHalalas': instance.grossSalesHalalas,
  'refundsHalalas': instance.refundsHalalas,
  'netSalesHalalas': instance.netSalesHalalas,
  'averageOrderValueHalalas': instance.averageOrderValueHalalas,
  'newCustomers': instance.newCustomers,
  'codOrdersCount': instance.codOrdersCount,
  'codSalesHalalas': instance.codSalesHalalas,
  'topProducts': instance.topProducts.map((e) => e.toJson()).toList(),
};
