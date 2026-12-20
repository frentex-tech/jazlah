//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/dashboard_attention_response_dto.dart';
import 'package:jazla_api/src/model/dashboard_day_orders_response_dto.dart';
import 'package:jazla_api/src/model/dashboard_amount_kpi_response_dto.dart';
import 'package:jazla_api/src/model/dashboard_on_time_kpi_response_dto.dart';
import 'package:jazla_api/src/model/dashboard_status_split_response_dto.dart';
import 'package:jazla_api/src/model/dashboard_count_kpi_response_dto.dart';
import 'package:jazla_api/src/model/dashboard_top_vendor_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_dashboard_overview_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminDashboardOverviewResponseDto {
  /// Returns a new [AdminDashboardOverviewResponseDto] instance.
  AdminDashboardOverviewResponseDto({

    required  this.range,

    required  this.orders,

    required  this.revenue,

    required  this.averageOrderValue,

    required  this.onTimeDelivery,

    required  this.ordersPerDay,

    required  this.todayByStatus,

    required  this.topVendors,

    required  this.attention,
  });

      /// The window used for `ordersPerDay` (and the admin’s `topVendors`).
  @JsonKey(
    
    name: r'range',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminDashboardOverviewResponseDtoRangeEnum.unknownDefaultOpenApi,
  )


  final AdminDashboardOverviewResponseDtoRangeEnum range;



      /// Orders placed that count as sales (طلبات اليوم): not cancelled, returned or unpaid, as the KPIs.
  @JsonKey(
    
    name: r'orders',
    required: true,
    includeIfNull: false,
  )


  final DashboardCountKpiResponseDto orders;



      /// Sales (إيراد اليوم): the totals of those orders net of their succeeded refunds, as the KPIs’ `netSalesHalalas`; never null.
  @JsonKey(
    
    name: r'revenue',
    required: true,
    includeIfNull: false,
  )


  final DashboardAmountKpiResponseDto revenue;



      /// Average order value (متوسط قيمة الطلب): net sales divided by their orders, rounded down, never below zero; null on a day without sales.
  @JsonKey(
    
    name: r'averageOrderValue',
    required: true,
    includeIfNull: false,
  )


  final DashboardAmountKpiResponseDto averageOrderValue;



      /// On-time delivery (التسليم في الوقت).
  @JsonKey(
    
    name: r'onTimeDelivery',
    required: true,
    includeIfNull: false,
  )


  final DashboardOnTimeKpiResponseDto onTimeDelivery;



      /// Orders placed on each day of the window, oldest first, today last, zero-filled (7, 14 or 30 entries).
  @JsonKey(
    
    name: r'ordersPerDay',
    required: true,
    includeIfNull: false,
  )


  final List<DashboardDayOrdersResponseDto> ordersPerDay;



      /// Today’s orders by status group (حالات الطلبات اليوم).
  @JsonKey(
    
    name: r'todayByStatus',
    required: true,
    includeIfNull: false,
  )


  final DashboardStatusSplitResponseDto todayByStatus;



      /// The five stores with the most sales over the window, biggest first (fewer when fewer sold).
  @JsonKey(
    
    name: r'topVendors',
    required: true,
    includeIfNull: false,
  )


  final List<DashboardTopVendorResponseDto> topVendors;



      /// Needs your attention (تحتاج انتباهك).
  @JsonKey(
    
    name: r'attention',
    required: true,
    includeIfNull: false,
  )


  final DashboardAttentionResponseDto attention;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminDashboardOverviewResponseDto &&
      other.range == range &&
      other.orders == orders &&
      other.revenue == revenue &&
      other.averageOrderValue == averageOrderValue &&
      other.onTimeDelivery == onTimeDelivery &&
      other.ordersPerDay == ordersPerDay &&
      other.todayByStatus == todayByStatus &&
      other.topVendors == topVendors &&
      other.attention == attention;

    @override
    int get hashCode =>
        range.hashCode +
        orders.hashCode +
        revenue.hashCode +
        averageOrderValue.hashCode +
        onTimeDelivery.hashCode +
        ordersPerDay.hashCode +
        todayByStatus.hashCode +
        topVendors.hashCode +
        attention.hashCode;

  factory AdminDashboardOverviewResponseDto.fromJson(Map<String, dynamic> json) => _$AdminDashboardOverviewResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminDashboardOverviewResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The window used for `ordersPerDay` (and the admin’s `topVendors`).
enum AdminDashboardOverviewResponseDtoRangeEnum {
    /// The window used for `ordersPerDay` (and the admin’s `topVendors`).
@JsonValue(r'7d')
n7d(r'7d'),
    /// The window used for `ordersPerDay` (and the admin’s `topVendors`).
@JsonValue(r'14d')
n14d(r'14d'),
    /// The window used for `ordersPerDay` (and the admin’s `topVendors`).
@JsonValue(r'30d')
n30d(r'30d'),
    /// The window used for `ordersPerDay` (and the admin’s `topVendors`).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminDashboardOverviewResponseDtoRangeEnum(this.value);

final String value;

@override
String toString() => value;
}


