//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/order_summary_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_board_column_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderBoardColumnResponseDto {
  /// Returns a new [OrderBoardColumnResponseDto] instance.
  OrderBoardColumnResponseDto({

    required  this.status,

    required  this.orders,
  });

      /// The status of every order in the column.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OrderBoardColumnResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final OrderBoardColumnResponseDtoStatusEnum status;



      /// The orders, oldest first.
  @JsonKey(
    
    name: r'orders',
    required: true,
    includeIfNull: false,
  )


  final List<OrderSummaryResponseDto> orders;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderBoardColumnResponseDto &&
      other.status == status &&
      other.orders == orders;

    @override
    int get hashCode =>
        status.hashCode +
        orders.hashCode;

  factory OrderBoardColumnResponseDto.fromJson(Map<String, dynamic> json) => _$OrderBoardColumnResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderBoardColumnResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The status of every order in the column.
enum OrderBoardColumnResponseDtoStatusEnum {
    /// The status of every order in the column.
@JsonValue(r'pending_payment')
pendingPayment(r'pending_payment'),
    /// The status of every order in the column.
@JsonValue(r'new')
new_(r'new'),
    /// The status of every order in the column.
@JsonValue(r'confirmed')
confirmed(r'confirmed'),
    /// The status of every order in the column.
@JsonValue(r'preparing')
preparing(r'preparing'),
    /// The status of every order in the column.
@JsonValue(r'ready')
ready(r'ready'),
    /// The status of every order in the column.
@JsonValue(r'picked_up')
pickedUp(r'picked_up'),
    /// The status of every order in the column.
@JsonValue(r'out_for_delivery')
outForDelivery(r'out_for_delivery'),
    /// The status of every order in the column.
@JsonValue(r'delivered')
delivered(r'delivered'),
    /// The status of every order in the column.
@JsonValue(r'collected')
collected(r'collected'),
    /// The status of every order in the column.
@JsonValue(r'cancelled')
cancelled(r'cancelled'),
    /// The status of every order in the column.
@JsonValue(r'delivery_failed')
deliveryFailed(r'delivery_failed'),
    /// The status of every order in the column.
@JsonValue(r'returned')
returned(r'returned'),
    /// The status of every order in the column.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const OrderBoardColumnResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


