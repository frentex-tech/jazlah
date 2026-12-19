//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'dashboard_day_orders_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DashboardDayOrdersResponseDto {
  /// Returns a new [DashboardDayOrdersResponseDto] instance.
  DashboardDayOrdersResponseDto({

    required  this.date,

    required  this.orders,
  });

      /// The Riyadh day, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// Orders placed that day that count as sales, not cancelled or returned (0 when none).
  @JsonKey(
    
    name: r'orders',
    required: true,
    includeIfNull: false,
  )


  final int orders;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DashboardDayOrdersResponseDto &&
      other.date == date &&
      other.orders == orders;

    @override
    int get hashCode =>
        date.hashCode +
        orders.hashCode;

  factory DashboardDayOrdersResponseDto.fromJson(Map<String, dynamic> json) => _$DashboardDayOrdersResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DashboardDayOrdersResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

