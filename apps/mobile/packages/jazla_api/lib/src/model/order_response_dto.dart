//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/order_refund_response_dto.dart';
import 'package:jazla_api/src/model/order_status.dart';
import 'package:jazla_api/src/model/order_type.dart';
import 'package:jazla_api/src/model/pickup_point_response_dto.dart';
import 'package:jazla_api/src/model/order_cooking_job_response_dto.dart';
import 'package:jazla_api/src/model/freshness_response_dto.dart';
import 'package:jazla_api/src/model/order_payment_summary_response_dto.dart';
import 'package:jazla_api/src/model/payment_method.dart';
import 'package:jazla_api/src/model/order_adha_response_dto.dart';
import 'package:jazla_api/src/model/time_window_dto.dart';
import 'package:jazla_api/src/model/order_vendor_response_dto.dart';
import 'package:jazla_api/src/model/order_customer_response_dto.dart';
import 'package:jazla_api/src/model/order_courier_response_dto.dart';
import 'package:jazla_api/src/model/order_history_entry_response_dto.dart';
import 'package:jazla_api/src/model/order_item_response_dto.dart';
import 'package:jazla_api/src/model/order_timeline_entry_response_dto.dart';
import 'package:jazla_api/src/model/order_address_response_dto.dart';
import 'package:jazla_api/src/model/fulfilment_method.dart';
import 'package:jazla_api/src/model/order_source.dart';
import 'package:json_annotation/json_annotation.dart';

part 'order_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OrderResponseDto {
  /// Returns a new [OrderResponseDto] instance.
  OrderResponseDto({

     this.freshness,

     this.slaughteredAt,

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

    required  this.createdAt,

    required  this.items,

    required  this.address,

    required  this.pickupPoint,

    required  this.window,

    required  this.adha,

    required  this.subtotalHalalas,

    required  this.discountHalalas,

    required  this.pointsDiscountHalalas,

    required  this.deliveryFeeHalalas,

    required  this.serviceFeeHalalas,

    required  this.occasionRequestId,

     this.source_,

     this.reservedAnimalId,

     this.depositHalalas,

     this.visitFeeCreditHalalas,

    required  this.paidHalalas,

    required  this.cashToCollectHalalas,

    required  this.vatHalalas,

    required  this.couponCode,

    required  this.notes,

    required  this.internalNote,

    required  this.cancelReason,

    required  this.expiresAt,

    required  this.payment,

    required  this.refunds,

    required  this.refundableHalalas,

    required  this.refundableCardHalalas,

    required  this.history,

    required  this.timeline,

    required  this.allowedTransitions,

    required  this.canCancel,

    required  this.canComplain,

    required  this.courier,

     this.cookingJob,
  });

      /// Optional freshness proof with private media links; included on authorized customer detail. Null without a record.
  @JsonKey(
    
    name: r'freshness',
    required: false,
    includeIfNull: false,
  )


  final FreshnessResponseDto? freshness;



      /// Recorded slaughter time (UTC), null before it is supplied.
  @JsonKey(
    
    name: r'slaughteredAt',
    required: false,
    includeIfNull: false,
  )


  final DateTime? slaughteredAt;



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



      /// When it was placed (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// The lines, in the order added.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<OrderItemResponseDto> items;



      /// The delivery address as placed; null for pickup.
  @JsonKey(
    
    name: r'address',
    required: true,
    includeIfNull: true,
  )


  final OrderAddressResponseDto? address;



      /// Where to collect it; null for delivery.
  @JsonKey(
    
    name: r'pickupPoint',
    required: true,
    includeIfNull: true,
  )


  final PickupPointResponseDto? pickupPoint;



      /// The delivery window, Riyadh time; null for pickup (see pickupPoint.hours), except an Eid al-Adha order, which answers its slot window, and an occasion order, which answers its request’s event window.
  @JsonKey(
    
    name: r'window',
    required: true,
    includeIfNull: true,
  )


  final TimeWindowDto? window;



      /// An Eid al-Adha order’s slot and the customer’s cancel deadline (ADH-API-1 #131); null for every other order.
  @JsonKey(
    
    name: r'adha',
    required: true,
    includeIfNull: true,
  )


  final OrderAdhaResponseDto? adha;



      /// The lines’ total, in halalas, VAT included.
  @JsonKey(
    
    name: r'subtotalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int subtotalHalalas;



      /// The coupon discount, in halalas; 0 for none. Never applied to the delivery fee.
  @JsonKey(
    
    name: r'discountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int discountHalalas;



      /// The loyalty points redeemed, in halalas, taken after the coupon; 0 for none. Never applied to the delivery fee. total = subtotal - discount - pointsDiscount + deliveryFee.
  @JsonKey(
    
    name: r'pointsDiscountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int pointsDiscountHalalas;



      /// The delivery fee, in halalas; 0 for pickup.
  @JsonKey(
    
    name: r'deliveryFeeHalalas',
    required: true,
    includeIfNull: false,
  )


  final int deliveryFeeHalalas;



      /// An occasion quote’s services (slaughter, cutting, packing), in halalas, inside totalHalalas; 0 for every other order. total = subtotal - discount - pointsDiscount + deliveryFee + serviceFee.
  @JsonKey(
    
    name: r'serviceFeeHalalas',
    required: true,
    includeIfNull: false,
  )


  final int serviceFeeHalalas;



      /// The occasion request the order was made for (GET …/occasions/{id}); null for every other order.
  @JsonKey(
    
    name: r'occasionRequestId',
    required: true,
    includeIfNull: true,
  )


  final String? occasionRequestId;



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



      /// What was paid so far, in halalas: the wallet part, the card part and the cash collected (payment.walletPaidHalalas + payment.cardOrCashPaidHalalas). An occasion order with only its deposit captured shows the deposit.
  @JsonKey(
    
    name: r'paidHalalas',
    required: true,
    includeIfNull: false,
  )


  final int paidHalalas;



      /// The cash to collect at delivery or pickup, in halalas: a COD order its total less the wallet part held; an occasion order with its balance in cash, that balance; 0 for every other order.
  @JsonKey(
    
    name: r'cashToCollectHalalas',
    required: true,
    includeIfNull: false,
  )


  final int cashToCollectHalalas;



      /// The VAT inside totalHalalas: round half up of total × 15 / 115.
  @JsonKey(
    
    name: r'vatHalalas',
    required: true,
    includeIfNull: false,
  )


  final int vatHalalas;



      /// The coupon applied, upper case; null for none.
  @JsonKey(
    
    name: r'couponCode',
    required: true,
    includeIfNull: true,
  )


  final String? couponCode;



      /// The customer’s note on the order; null for none.
  @JsonKey(
    
    name: r'notes',
    required: true,
    includeIfNull: true,
  )


  final String? notes;



      /// Admin responses: the admin team’s internal note (PATCH …/orders/{id}/internal-note); null for none, and always null in the customer app and the store’s responses.
  @JsonKey(
    
    name: r'internalNote',
    required: true,
    includeIfNull: true,
  )


  final String? internalNote;



      /// Why it was cancelled; for a rejected COD order this is the vendor’s or admin’s required transition note; `occasion_cancelled` when the customer cancels an occasion without a reason. Null otherwise.
  @JsonKey(
    
    name: r'cancelReason',
    required: true,
    includeIfNull: true,
  )


  final String? cancelReason;



      /// The online payment deadline, 15 minutes after placement. Null for cash on delivery.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? expiresAt;



      /// How it is paid.
  @JsonKey(
    
    name: r'payment',
    required: true,
    includeIfNull: false,
  )


  final OrderPaymentSummaryResponseDto payment;



      /// Refunds made; empty for none (Sprint 4).
  @JsonKey(
    
    name: r'refunds',
    required: true,
    includeIfNull: false,
  )


  final List<OrderRefundResponseDto> refunds;



      /// Admin order detail: what can still be refunded, in halalas (the captured card payment and the wallet part still held, less refunds not failed). 0 in the customer app and the store’s responses; the admin actions answer it as the detail does.
  @JsonKey(
    
    name: r'refundableHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundableHalalas;



      /// Admin order detail: the part of `refundableHalalas` that can still go back to the card that paid (what the card paid less its card refunds not failed; 0 without a captured card payment, or once all of it is refunded). 0 in the customer app and the store’s responses.
  @JsonKey(
    
    name: r'refundableCardHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundableCardHalalas;



      /// Every move of the order, oldest first.
  @JsonKey(
    
    name: r'history',
    required: true,
    includeIfNull: false,
  )


  final List<OrderHistoryEntryResponseDto> history;



      /// Admin order detail: everything that happened to the order, oldest first, in one list (status moves, card payments captured or failed, refunds, couriers assigned, reschedules, complaints opened and closed). Empty in the customer app and the store’s responses; the admin actions answer it as the detail does.
  @JsonKey(
    
    name: r'timeline',
    required: true,
    includeIfNull: false,
  )


  final List<OrderTimelineEntryResponseDto> timeline;



      /// The statuses this caller may move it to now with POST …/orders/{id}/transition, from the order state machine; empty for none. Customers cannot move order statuses in Sprint 3.
  @JsonKey(
    
    name: r'allowedTransitions',
    required: true,
    includeIfNull: false,
  )


  final List<OrderStatus> allowedTransitions;



      /// Whether the caller’s cancel-with-refund route takes the order now, while `features.cancellation` is on. Customer app: show «إلغاء الطلب» (before the store starts preparing; an Eid al-Adha order also only until `adha.cancelUntil`). Admin order detail: enable «إلغاء واسترداد» (POST /v1/admin/orders/{id}/cancel: any stage before delivery; not `allowedTransitions`). False in the store’s responses; the actions answer it as the detail does.
  @JsonKey(
    
    name: r'canCancel',
    required: true,
    includeIfNull: false,
  )


  final bool canCancel;



      /// Customer app: show «عندي مشكلة». True only for a delivered or collected order within `complaintWindowHours` of its (last) delivery or collection, while `features.complaints` is on and the order has no open complaint (POST /v1/customer/orders/{id}/complaints takes it then). False in the admin’s and the store’s responses and when an order is just placed or paid.
  @JsonKey(
    
    name: r'canComplain',
    required: true,
    includeIfNull: false,
  )


  final bool canComplain;



      /// The manual courier recorded on a delivery order’s shipment (by the admin or the store); null until one is recorded, and for pickup.
  @JsonKey(
    
    name: r'courier',
    required: true,
    includeIfNull: true,
  )


  final OrderCourierResponseDto? courier;



      /// The cooking job of a cooking order (KIT-API-2): the customer’s steps, and the whole job in `job` for admins and the store; null without a job or while `features.kitchens` is off. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'cookingJob',
    required: false,
    includeIfNull: false,
  )


  final OrderCookingJobResponseDto? cookingJob;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OrderResponseDto &&
      other.freshness == freshness &&
      other.slaughteredAt == slaughteredAt &&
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
      other.createdAt == createdAt &&
      other.items == items &&
      other.address == address &&
      other.pickupPoint == pickupPoint &&
      other.window == window &&
      other.adha == adha &&
      other.subtotalHalalas == subtotalHalalas &&
      other.discountHalalas == discountHalalas &&
      other.pointsDiscountHalalas == pointsDiscountHalalas &&
      other.deliveryFeeHalalas == deliveryFeeHalalas &&
      other.serviceFeeHalalas == serviceFeeHalalas &&
      other.occasionRequestId == occasionRequestId &&
      other.source_ == source_ &&
      other.reservedAnimalId == reservedAnimalId &&
      other.depositHalalas == depositHalalas &&
      other.visitFeeCreditHalalas == visitFeeCreditHalalas &&
      other.paidHalalas == paidHalalas &&
      other.cashToCollectHalalas == cashToCollectHalalas &&
      other.vatHalalas == vatHalalas &&
      other.couponCode == couponCode &&
      other.notes == notes &&
      other.internalNote == internalNote &&
      other.cancelReason == cancelReason &&
      other.expiresAt == expiresAt &&
      other.payment == payment &&
      other.refunds == refunds &&
      other.refundableHalalas == refundableHalalas &&
      other.refundableCardHalalas == refundableCardHalalas &&
      other.history == history &&
      other.timeline == timeline &&
      other.allowedTransitions == allowedTransitions &&
      other.canCancel == canCancel &&
      other.canComplain == canComplain &&
      other.courier == courier &&
      other.cookingJob == cookingJob;

    @override
    int get hashCode =>
        (freshness == null ? 0 : freshness.hashCode) +
        (slaughteredAt == null ? 0 : slaughteredAt.hashCode) +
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
        createdAt.hashCode +
        items.hashCode +
        (address == null ? 0 : address.hashCode) +
        (pickupPoint == null ? 0 : pickupPoint.hashCode) +
        (window == null ? 0 : window.hashCode) +
        (adha == null ? 0 : adha.hashCode) +
        subtotalHalalas.hashCode +
        discountHalalas.hashCode +
        pointsDiscountHalalas.hashCode +
        deliveryFeeHalalas.hashCode +
        serviceFeeHalalas.hashCode +
        (occasionRequestId == null ? 0 : occasionRequestId.hashCode) +
        source_.hashCode +
        (reservedAnimalId == null ? 0 : reservedAnimalId.hashCode) +
        depositHalalas.hashCode +
        visitFeeCreditHalalas.hashCode +
        paidHalalas.hashCode +
        cashToCollectHalalas.hashCode +
        vatHalalas.hashCode +
        (couponCode == null ? 0 : couponCode.hashCode) +
        (notes == null ? 0 : notes.hashCode) +
        (internalNote == null ? 0 : internalNote.hashCode) +
        (cancelReason == null ? 0 : cancelReason.hashCode) +
        (expiresAt == null ? 0 : expiresAt.hashCode) +
        payment.hashCode +
        refunds.hashCode +
        refundableHalalas.hashCode +
        refundableCardHalalas.hashCode +
        history.hashCode +
        timeline.hashCode +
        allowedTransitions.hashCode +
        canCancel.hashCode +
        canComplain.hashCode +
        (courier == null ? 0 : courier.hashCode) +
        (cookingJob == null ? 0 : cookingJob.hashCode);

  factory OrderResponseDto.fromJson(Map<String, dynamic> json) => _$OrderResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OrderResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

