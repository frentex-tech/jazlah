//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/shipment_status.dart';
import 'package:jazla_api/src/model/shipment_history_response_dto.dart';
import 'package:jazla_api/src/model/time_window_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'shipment_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ShipmentResponseDto {
  /// Returns a new [ShipmentResponseDto] instance.
  ShipmentResponseDto({

    required  this.id,

    required  this.orderId,

    required  this.orderNumber,

    required  this.deliveryDate,

    required  this.window,

    required  this.vendorId,

    required  this.provider,

    required  this.externalId,

    required  this.status,

    required  this.active,

    required  this.courierName,

    required  this.courierPhone,

    required  this.trackingUrl,

    required  this.codAmountHalalas,

    required  this.attempts,

    required  this.createdAt,

    required  this.history,
  });

      /// Shipment ID.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Order ID.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



      /// The order’s number, as staff and customers see it.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: false,
  )


  final String orderNumber;



      /// The day this shipment was made for, Riyadh, `yyyy-MM-dd` (what `from`/`to` filter on). A reschedule cancels the shipment, which keeps its day, and makes a new one for the new day.
  @JsonKey(
    
    name: r'deliveryDate',
    required: true,
    includeIfNull: false,
  )


  final DateTime deliveryDate;



      /// The delivery window this shipment was made for, Riyadh time; null when the order has none.
  @JsonKey(
    
    name: r'window',
    required: true,
    includeIfNull: true,
  )


  final TimeWindowDto? window;



      /// Fulfilling vendor.
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// Provider recorded on this shipment.
  @JsonKey(
    
    name: r'provider',
    required: true,
    includeIfNull: false,
  )


  final String provider;



      /// Provider reference; null in manual mode.
  @JsonKey(
    
    name: r'externalId',
    required: true,
    includeIfNull: true,
  )


  final String? externalId;



      /// Current status.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ShipmentStatus.unknownDefaultOpenApi,
  )


  final ShipmentStatus status;



      /// Whether this is an open shipment.
  @JsonKey(
    
    name: r'active',
    required: true,
    includeIfNull: false,
  )


  final bool active;



      /// Assigned courier.
  @JsonKey(
    
    name: r'courierName',
    required: true,
    includeIfNull: true,
  )


  final String? courierName;



      /// Assigned courier phone.
  @JsonKey(
    
    name: r'courierPhone',
    required: true,
    includeIfNull: true,
  )


  final String? courierPhone;



      /// Tracking link when supplied by provider.
  @JsonKey(
    
    name: r'trackingUrl',
    required: true,
    includeIfNull: true,
  )


  final String? trackingUrl;



      /// Cash due to courier, integer halalas.
          // minimum: 0
  @JsonKey(
    
    name: r'codAmountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int codAmountHalalas;



      /// Delivery attempt number for this order.
          // minimum: 1
  @JsonKey(
    
    name: r'attempts',
    required: true,
    includeIfNull: false,
  )


  final int attempts;



      /// Created at (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// Append-only status history, oldest first.
  @JsonKey(
    
    name: r'history',
    required: true,
    includeIfNull: false,
  )


  final List<ShipmentHistoryResponseDto> history;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ShipmentResponseDto &&
      other.id == id &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.deliveryDate == deliveryDate &&
      other.window == window &&
      other.vendorId == vendorId &&
      other.provider == provider &&
      other.externalId == externalId &&
      other.status == status &&
      other.active == active &&
      other.courierName == courierName &&
      other.courierPhone == courierPhone &&
      other.trackingUrl == trackingUrl &&
      other.codAmountHalalas == codAmountHalalas &&
      other.attempts == attempts &&
      other.createdAt == createdAt &&
      other.history == history;

    @override
    int get hashCode =>
        id.hashCode +
        orderId.hashCode +
        orderNumber.hashCode +
        deliveryDate.hashCode +
        (window == null ? 0 : window.hashCode) +
        vendorId.hashCode +
        provider.hashCode +
        (externalId == null ? 0 : externalId.hashCode) +
        status.hashCode +
        active.hashCode +
        (courierName == null ? 0 : courierName.hashCode) +
        (courierPhone == null ? 0 : courierPhone.hashCode) +
        (trackingUrl == null ? 0 : trackingUrl.hashCode) +
        codAmountHalalas.hashCode +
        attempts.hashCode +
        createdAt.hashCode +
        history.hashCode;

  factory ShipmentResponseDto.fromJson(Map<String, dynamic> json) => _$ShipmentResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ShipmentResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

