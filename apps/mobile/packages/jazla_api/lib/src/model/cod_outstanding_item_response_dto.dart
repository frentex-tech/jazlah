//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cod_outstanding_item_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CodOutstandingItemResponseDto {
  /// Returns a new [CodOutstandingItemResponseDto] instance.
  CodOutstandingItemResponseDto({

    required  this.shipmentId,

    required  this.orderId,

    required  this.provider,

    required  this.amountHalalas,

    required  this.settlementId,
  });

      /// Shipment that collected cash.
  @JsonKey(
    
    name: r'shipmentId',
    required: true,
    includeIfNull: false,
  )


  final String shipmentId;



      /// Delivered order.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



      /// Delivery provider owing this cash.
  @JsonKey(
    
    name: r'provider',
    required: true,
    includeIfNull: false,
  )


  final String provider;



      /// Cash collected, in halalas.
          // minimum: 0
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// Pending batch, or null when unreserved.
  @JsonKey(
    
    name: r'settlementId',
    required: true,
    includeIfNull: true,
  )


  final String? settlementId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CodOutstandingItemResponseDto &&
      other.shipmentId == shipmentId &&
      other.orderId == orderId &&
      other.provider == provider &&
      other.amountHalalas == amountHalalas &&
      other.settlementId == settlementId;

    @override
    int get hashCode =>
        shipmentId.hashCode +
        orderId.hashCode +
        provider.hashCode +
        amountHalalas.hashCode +
        (settlementId == null ? 0 : settlementId.hashCode);

  factory CodOutstandingItemResponseDto.fromJson(Map<String, dynamic> json) => _$CodOutstandingItemResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CodOutstandingItemResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

