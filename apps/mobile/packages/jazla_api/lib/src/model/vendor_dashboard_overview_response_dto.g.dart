// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_dashboard_overview_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorDashboardOverviewResponseDto _$VendorDashboardOverviewResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorDashboardOverviewResponseDto', json, (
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
      'waitingOrders',
      'products',
    ],
  );
  final val = VendorDashboardOverviewResponseDto(
    range: $checkedConvert(
      'range',
      (v) => $enumDecode(
        _$VendorDashboardOverviewResponseDtoRangeEnumEnumMap,
        v,
        unknownValue:
            VendorDashboardOverviewResponseDtoRangeEnum.unknownDefaultOpenApi,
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
    waitingOrders: $checkedConvert(
      'waitingOrders',
      (v) => WaitingOrdersResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    products: $checkedConvert(
      'products',
      (v) => StoreProductCountsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorDashboardOverviewResponseDtoToJson(
  VendorDashboardOverviewResponseDto instance,
) => <String, dynamic>{
  'range':
      _$VendorDashboardOverviewResponseDtoRangeEnumEnumMap[instance.range]!,
  'orders': instance.orders.toJson(),
  'revenue': instance.revenue.toJson(),
  'averageOrderValue': instance.averageOrderValue.toJson(),
  'onTimeDelivery': instance.onTimeDelivery.toJson(),
  'ordersPerDay': instance.ordersPerDay.map((e) => e.toJson()).toList(),
  'todayByStatus': instance.todayByStatus.toJson(),
  'waitingOrders': instance.waitingOrders.toJson(),
  'products': instance.products.toJson(),
};

const _$VendorDashboardOverviewResponseDtoRangeEnumEnumMap = {
  VendorDashboardOverviewResponseDtoRangeEnum.n7d: '7d',
  VendorDashboardOverviewResponseDtoRangeEnum.n14d: '14d',
  VendorDashboardOverviewResponseDtoRangeEnum.n30d: '30d',
  VendorDashboardOverviewResponseDtoRangeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
