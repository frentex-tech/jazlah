// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_dashboard_overview_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminDashboardOverviewResponseDto _$AdminDashboardOverviewResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminDashboardOverviewResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'range',
      'orders',
      'revenue',
      'averageOrderValue',
      'onTimeDelivery',
      'ordersPerDay',
      'todayByStatus',
      'topVendors',
      'attention',
    ],
  );
  final val = AdminDashboardOverviewResponseDto(
    range: $checkedConvert(
      'range',
      (v) => $enumDecode(
        _$AdminDashboardOverviewResponseDtoRangeEnumEnumMap,
        v,
        unknownValue:
            AdminDashboardOverviewResponseDtoRangeEnum.unknownDefaultOpenApi,
      ),
    ),
    orders: $checkedConvert(
      'orders',
      (v) => DashboardCountKpiResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    revenue: $checkedConvert(
      'revenue',
      (v) => DashboardAmountKpiResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    averageOrderValue: $checkedConvert(
      'averageOrderValue',
      (v) => DashboardAmountKpiResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    onTimeDelivery: $checkedConvert(
      'onTimeDelivery',
      (v) => DashboardOnTimeKpiResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    ordersPerDay: $checkedConvert(
      'ordersPerDay',
      (v) => (v as List<dynamic>)
          .map(
            (e) => DashboardDayOrdersResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    todayByStatus: $checkedConvert(
      'todayByStatus',
      (v) =>
          DashboardStatusSplitResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    topVendors: $checkedConvert(
      'topVendors',
      (v) => (v as List<dynamic>)
          .map(
            (e) => DashboardTopVendorResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    attention: $checkedConvert(
      'attention',
      (v) => DashboardAttentionResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminDashboardOverviewResponseDtoToJson(
  AdminDashboardOverviewResponseDto instance,
) => <String, dynamic>{
  'range': _$AdminDashboardOverviewResponseDtoRangeEnumEnumMap[instance.range]!,
  'orders': instance.orders.toJson(),
  'revenue': instance.revenue.toJson(),
  'averageOrderValue': instance.averageOrderValue.toJson(),
  'onTimeDelivery': instance.onTimeDelivery.toJson(),
  'ordersPerDay': instance.ordersPerDay.map((e) => e.toJson()).toList(),
  'todayByStatus': instance.todayByStatus.toJson(),
  'topVendors': instance.topVendors.map((e) => e.toJson()).toList(),
  'attention': instance.attention.toJson(),
};

const _$AdminDashboardOverviewResponseDtoRangeEnumEnumMap = {
  AdminDashboardOverviewResponseDtoRangeEnum.n7d: '7d',
  AdminDashboardOverviewResponseDtoRangeEnum.n14d: '14d',
  AdminDashboardOverviewResponseDtoRangeEnum.n30d: '30d',
  AdminDashboardOverviewResponseDtoRangeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
