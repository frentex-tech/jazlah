//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/order_vendor_response_dto.dart';
import 'package:jazla_api/src/model/order_status.dart';
import 'package:jazla_api/src/model/order_type.dart';
import 'package:jazla_api/src/model/order_customer_response_dto.dart';
import 'package:jazla_api/src/model/payment_method.dart';
import 'package:jazla_api/src/model/fulfilment_method.dart';
import 'package:jazla_api/src/model/order_source.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_summary_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderSummaryResponseDto {
  /// Returns a new [OrderSummaryResponseDto] instance.
  OrderSummaryResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.orderType,

    required  this.fulfilment,

    required  this.fulfilmentDate,

    required  this.vendor,

    required  this.customer,

    required  this.paymentMethod,

    required  this.totalHalalas,

     this.refundPendingHalalas,

     this.imageUrl,

     this.itemCount,

     this.itemNames,

     this.hasCookingJob,

    required  this.createdAt,

     this.source_,

     this.reservedAnimalId,

     this.depositHalalas,

     this.visitFeeCreditHalalas,
  });

      /// The order (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The order number customers and staff quote: `JZ-` + the Riyadh date `YYMMDD` + `-` + a 4-digit sequence of that day.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// Where the order is.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OrderStatus.unknownDefaultOpenApi,
  )


  final OrderStatus status;



      /// The kind of order, from its lines; `mixed` for several kinds.
  @JsonKey(
    
    name: r'orderType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OrderType.unknownDefaultOpenApi,
  )


  final OrderType orderType;



      /// Delivered or picked up.
  @JsonKey(
    
    name: r'fulfilment',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FulfilmentMethod.unknownDefaultOpenApi,
  )


  final FulfilmentMethod fulfilment;



      /// The delivery or pickup day, Riyadh calendar `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'fulfilmentDate',
    required: true,
    includeIfNull: false,
  )


  final String fulfilmentDate;



      /// The store that fulfils it.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: false,
  )


  final OrderVendorResponseDto vendor;



      /// Who placed it.
  @JsonKey(
    
    name: r'customer',
    required: true,
    includeIfNull: false,
  )


  final OrderCustomerResponseDto customer;



      /// The method chosen (beside any wallet part).
  @JsonKey(
    
    name: r'paymentMethod',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PaymentMethod.unknownDefaultOpenApi,
  )


  final PaymentMethod paymentMethod;



      /// What the customer pays in all, in halalas, VAT included.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// Admin orders list only (left out elsewhere): what can still be refunded of a cancelled or returned order, in halalas; 0 for any other. The «بانتظار الاسترداد» view (`refundPending=true`) lists those above 0. Refund by the detail's `refundableHalalas`, read live.
  @JsonKey(
    
    name: r'refundPendingHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? refundPendingHalalas;



      /// The picture of the row: the first line’s product image as ordered, else the store logo as it was when the order was placed, else null (show a placeholder). Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'imageUrl',
    required: false,
    includeIfNull: false,
  )


  final String? imageUrl;



      /// How many lines the order has (lines, not the sum of their quantities); `itemCount` minus the length of `itemNames` is the \"+N more\". Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'itemCount',
    required: false,
    includeIfNull: false,
  )


  final int? itemCount;



      /// The product names of the first lines as ordered, in order, at most 3 (e.g. \"نعيمي، حري +2\"). Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'itemNames',
    required: false,
    includeIfNull: false,
  )


  final List<LocalizedTextResponseDto>? itemNames;



      /// Whether the order has a cooking job (at least one line with a cook dish, whatever the order type; KIT-API-1). The orders board shows the cooking badge from it. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'hasCookingJob',
    required: false,
    includeIfNull: false,
  )


  final bool? hasCookingJob;



      /// When it was placed (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// Where the order came from (animals.md D2): `animal` for a reserved animal’s slaughter order, `occasion` for an occasion request’s order (also with a linked animal), otherwise `cart`. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'source',
    required: false,
    includeIfNull: false,
  unknownEnumValue: OrderSource.unknownDefaultOpenApi,
  )


  final OrderSource? source_;



      /// The reserved animal the order slaughters (GET …/animals/{id}); null for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'reservedAnimalId',
    required: false,
    includeIfNull: false,
  )


  final String? reservedAnimalId;



      /// The reserved animal’s deposit, already paid and subtracted from the total, halalas; 0 for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'depositHalalas',
    required: false,
    includeIfNull: false,
  )


  final num? depositHalalas;



      /// The farm-visit fee credited to the reserved animal, subtracted from the total, halalas; 0 for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'visitFeeCreditHalalas',
    required: false,
    includeIfNull: false,
  )


  final num? visitFeeCreditHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderSummaryResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.orderType == orderType &&
      other.fulfilment == fulfilment &&
      other.fulfilmentDate == fulfilmentDate &&
      other.vendor == vendor &&
      other.customer == customer &&
      other.paymentMethod == paymentMethod &&
      other.totalHalalas == totalHalalas &&
      other.refundPendingHalalas == refundPendingHalalas &&
      other.imageUrl == imageUrl &&
      other.itemCount == itemCount &&
      other.itemNames == itemNames &&
      other.hasCookingJob == hasCookingJob &&
      other.createdAt == createdAt &&
      other.source_ == source_ &&
      other.reservedAnimalId == reservedAnimalId &&
      other.depositHalalas == depositHalalas &&
      other.visitFeeCreditHalalas == visitFeeCreditHalalas;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        orderType.hashCode +
        fulfilment.hashCode +
        fulfilmentDate.hashCode +
        vendor.hashCode +
        customer.hashCode +
        paymentMethod.hashCode +
        totalHalalas.hashCode +
        refundPendingHalalas.hashCode +
        (imageUrl == null ? 0 : imageUrl.hashCode) +
        itemCount.hashCode +
        itemNames.hashCode +
        hasCookingJob.hashCode +
        createdAt.hashCode +
        source_.hashCode +
        (reservedAnimalId == null ? 0 : reservedAnimalId.hashCode) +
        depositHalalas.hashCode +
        visitFeeCreditHalalas.hashCode;

  factory OrderSummaryResponseDto.fromJson(Map<String, dynamic> json) => _$OrderSummaryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderSummaryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

