//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/dashboard_top_product_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_dashboard_kpis_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminDashboardKpisResponseDto {
  /// Returns a new [AdminDashboardKpisResponseDto] instance.
  AdminDashboardKpisResponseDto({

    required  this.from,

    required  this.to,

    required  this.ordersCount,

    required  this.grossSalesHalalas,

    required  this.refundsHalalas,

    required  this.netSalesHalalas,

    required  this.averageOrderValueHalalas,

    required  this.newCustomers,

    required  this.codOrdersCount,

    required  this.codSalesHalalas,

    required  this.topProducts,
  });

      /// The first day.
  @JsonKey(
    
    name: r'from',
    required: true,
    includeIfNull: false,
  )


  final DateTime from;



      /// The last day, included.
  @JsonKey(
    
    name: r'to',
    required: true,
    includeIfNull: false,
  )


  final DateTime to;



      /// Orders placed (paid or cash on delivery), cancelled ones excluded.
  @JsonKey(
    
    name: r'ordersCount',
    required: true,
    includeIfNull: false,
  )


  final int ordersCount;



      /// Their totals, in halalas.
  @JsonKey(
    
    name: r'grossSalesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int grossSalesHalalas;



      /// Refunded in the range, in halalas.
  @JsonKey(
    
    name: r'refundsHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundsHalalas;



      /// Gross minus refunds, in halalas.
  @JsonKey(
    
    name: r'netSalesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int netSalesHalalas;



      /// Net sales per order, in halalas, rounded down; 0 with no orders.
  @JsonKey(
    
    name: r'averageOrderValueHalalas',
    required: true,
    includeIfNull: false,
  )


  final int averageOrderValueHalalas;



      /// Customers who signed up in the range.
  @JsonKey(
    
    name: r'newCustomers',
    required: true,
    includeIfNull: false,
  )


  final int newCustomers;



      /// Orders paid cash on delivery (share = this / ordersCount).
  @JsonKey(
    
    name: r'codOrdersCount',
    required: true,
    includeIfNull: false,
  )


  final int codOrdersCount;



      /// Their totals, in halalas.
  @JsonKey(
    
    name: r'codSalesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int codSalesHalalas;



      /// The 10 best-selling products by net sales.
  @JsonKey(
    
    name: r'topProducts',
    required: true,
    includeIfNull: false,
  )


  final List<DashboardTopProductResponseDto> topProducts;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminDashboardKpisResponseDto &&
      other.from == from &&
      other.to == to &&
      other.ordersCount == ordersCount &&
      other.grossSalesHalalas == grossSalesHalalas &&
      other.refundsHalalas == refundsHalalas &&
      other.netSalesHalalas == netSalesHalalas &&
      other.averageOrderValueHalalas == averageOrderValueHalalas &&
      other.newCustomers == newCustomers &&
      other.codOrdersCount == codOrdersCount &&
      other.codSalesHalalas == codSalesHalalas &&
      other.topProducts == topProducts;

    @override
    int get hashCode =>
        from.hashCode +
        to.hashCode +
        ordersCount.hashCode +
        grossSalesHalalas.hashCode +
        refundsHalalas.hashCode +
        netSalesHalalas.hashCode +
        averageOrderValueHalalas.hashCode +
        newCustomers.hashCode +
        codOrdersCount.hashCode +
        codSalesHalalas.hashCode +
        topProducts.hashCode;

  factory AdminDashboardKpisResponseDto.fromJson(Map<String, dynamic> json) => _$AdminDashboardKpisResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminDashboardKpisResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

