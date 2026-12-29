//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_actor_type.dart';
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/occasion_customer_action.dart';
import 'package:jazla_api/src/model/occasion_review_reason.dart';
import 'package:jazla_api/src/model/occasion_line_response_dto.dart';
import 'package:jazla_api/src/model/occasion_balance_method.dart';
import 'package:jazla_api/src/model/occasion_request_status.dart';
import 'package:jazla_api/src/model/occasion_fulfilment.dart';
import 'package:jazla_api/src/model/time_window_dto.dart';
import 'package:jazla_api/src/model/occasion_payment_part_status.dart';
import 'package:jazla_api/src/model/occasion_linked_animal_response_dto.dart';
import 'package:jazla_api/src/model/occasion_breakdown_entry_response_dto.dart';
import 'package:jazla_api/src/model/occasion_address_response_dto.dart';
import 'package:jazla_api/src/model/occasion_quote_response_dto.dart';
import 'package:jazla_api/src/model/occasion_payment_method.dart';
import 'package:jazla_api/src/model/occasion_refund_response_dto.dart';
import 'package:jazla_api/src/model/occasion_type_ref_response_dto.dart';
import 'package:jazla_api/src/model/occasion_payment_part_response_dto.dart';
import 'package:jazla_api/src/model/occasion_pickup_point_response_dto.dart';
import 'package:jazla_api/src/model/occasion_timeline_entry_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionResponseDto {
  /// Returns a new [OccasionResponseDto] instance.
  OccasionResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.type,

    required  this.summary,

    required  this.hostName,

    required  this.guestCount,

    required  this.carcasses,

    required  this.eventDate,

    required  this.window,

    required  this.fulfilment,

    required  this.address,

    required  this.city,

    required  this.pickupPoint,

    required  this.locationNote,

    required  this.notes,

    required  this.lines,

    required  this.breakdown,

    required  this.estimateHalalas,

    required  this.quotedHalalas,

    required  this.totalHalalas,

    required  this.vatHalalas,

    required  this.reviewReason,

    required  this.changeRequestNote,

    required  this.quote,

    required  this.quoteExpiresAt,

    required  this.depositPct,

    required  this.depositHalalas,

    required  this.balanceHalalas,

     this.linkedAnimal,

     this.prepaidHalalas,

     this.depositDueHalalas,

     this.balanceDueHalalas,

    required  this.balanceOpensAt,

    required  this.balanceDueAt,

    required  this.balanceMethod,

    required  this.payments,

    required  this.paidHalalas,

    required  this.balanceStatus,

    required  this.paymentMethods,

    required  this.refunds,

    required  this.refundOnCancelHalalas,

    required  this.allowedActions,

    required  this.orderId,

    required  this.orderNumber,

    required  this.cancelledBy,

    required  this.cancelReason,

    required  this.timeline,

    required  this.createdAt,

    required  this.updatedAt,
  });

      /// The request (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The number the customer quotes, `OC-<n>`.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// `needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionRequestStatus.unknownDefaultOpenApi,
  )


  final OccasionRequestStatus status;



      /// The occasion type.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  )


  final OccasionTypeRefResponseDto type;



      /// The lines on one line, e.g. «2 × خروف نعيمي».
  @JsonKey(
    
    name: r'summary',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto summary;



      /// The host’s name («اسم صاحب المناسبة»).
  @JsonKey(
    
    name: r'hostName',
    required: true,
    includeIfNull: false,
  )


  final String hostName;



      /// How many guests; null when not given.
  @JsonKey(
    
    name: r'guestCount',
    required: true,
    includeIfNull: true,
  )


  final int? guestCount;



      /// How many carcasses in all.
  @JsonKey(
    
    name: r'carcasses',
    required: true,
    includeIfNull: false,
  )


  final int carcasses;



      /// The event’s Riyadh day, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'eventDate',
    required: true,
    includeIfNull: false,
  )


  final String eventDate;



      /// The arrival window, Riyadh time.
  @JsonKey(
    
    name: r'window',
    required: true,
    includeIfNull: false,
  )


  final TimeWindowDto window;



      /// `delivery` («توصيل») or `pickup` («استلام»).
  @JsonKey(
    
    name: r'fulfilment',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionFulfilment.unknownDefaultOpenApi,
  )


  final OccasionFulfilment fulfilment;



      /// The delivery address as sent; null for pickup.
  @JsonKey(
    
    name: r'address',
    required: true,
    includeIfNull: true,
  )


  final OccasionAddressResponseDto? address;



      /// The delivery city, as the customer wrote it (the same text in both languages), as in the list rows; null for pickup or without a city.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? city;



      /// Where to collect, for pickup; null for delivery.
  @JsonKey(
    
    name: r'pickupPoint',
    required: true,
    includeIfNull: true,
  )


  final OccasionPickupPointResponseDto? pickupPoint;



      /// A note on the place («وصف المكان»); null when none.
  @JsonKey(
    
    name: r'locationNote',
    required: true,
    includeIfNull: true,
  )


  final String? locationNote;



      /// The customer’s notes («ملاحظات»); a request with notes waits for an admin quote. Null when none.
  @JsonKey(
    
    name: r'notes',
    required: true,
    includeIfNull: true,
  )


  final String? notes;



      /// The lines, in order.
  @JsonKey(
    
    name: r'lines',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionLineResponseDto> lines;



      /// The price breakdown of `totalHalalas` («ملخص السعر»).
  @JsonKey(
    
    name: r'breakdown',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionBreakdownEntryResponseDto> breakdown;



      /// The estimate, halalas, VAT included: what the request was priced at when sent. Never changes.
  @JsonKey(
    
    name: r'estimateHalalas',
    required: true,
    includeIfNull: false,
  )


  final int estimateHalalas;



      /// The quote, halalas; null while `needs_quote`.
  @JsonKey(
    
    name: r'quotedHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? quotedHalalas;



      /// What the customer pays: the quote, or the estimate while `needs_quote`.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// The VAT inside `totalHalalas` (15/115, half up); informational.
  @JsonKey(
    
    name: r'vatHalalas',
    required: true,
    includeIfNull: false,
  )


  final int vatHalalas;



      /// Why it waits or waited for an admin quote: `carcasses`, `amount`, `notes`, `change_request`; null when quoted automatically.
  @JsonKey(
    
    name: r'reviewReason',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionReviewReason.unknownDefaultOpenApi,
  )


  final OccasionReviewReason? reviewReason;



      /// The customer’s note asking for another quote; null when none.
  @JsonKey(
    
    name: r'changeRequestNote',
    required: true,
    includeIfNull: true,
  )


  final String? changeRequestNote;



      /// The quote; null while `needs_quote`.
  @JsonKey(
    
    name: r'quote',
    required: true,
    includeIfNull: true,
  )


  final OccasionQuoteResponseDto? quote;



      /// Until when the quote can be accepted and the first payment made (UTC); null while `needs_quote`.
  @JsonKey(
    
    name: r'quoteExpiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? quoteExpiresAt;



      /// The deposit’s share of the quote, percent (100: no balance); null until quoted.
  @JsonKey(
    
    name: r'depositPct',
    required: true,
    includeIfNull: true,
  )


  final int? depositPct;



      /// The deposit («العربون»), halalas (half up); null until quoted.
  @JsonKey(
    
    name: r'depositHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? depositHalalas;



      /// The balance («الباقي»), halalas: the quote less the deposit; null until quoted.
  @JsonKey(
    
    name: r'balanceHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? balanceHalalas;



      /// The reserved animal linked to the request (animals.md §4.4); null without one. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'linkedAnimal',
    required: false,
    includeIfNull: false,
  )


  final OccasionLinkedAnimalResponseDto? linkedAnimal;



      /// Already paid toward the occasion by the linked animal (its deposit + visit-fee credit), halalas; 0 without one. Comes off the deposit first, then the balance. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'prepaidHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? prepaidHalalas;



      /// The deposit still to pay: `depositHalalas` less `prepaidHalalas`, never below 0, halalas; null until quoted. Equal to `depositHalalas` without a linked animal. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'depositDueHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? depositDueHalalas;



      /// The balance still to pay: `balanceHalalas` less what `prepaidHalalas` leaves after the deposit, never below 0, halalas; null until quoted. Equal to `balanceHalalas` without a linked animal. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'balanceDueHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? balanceDueHalalas;



      /// When the balance can first be paid: the deposit’s capture (UTC); null before.
  @JsonKey(
    
    name: r'balanceOpensAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? balanceOpensAt;



      /// When the balance is due (UTC); null before the deposit and once the request is cancelled.
  @JsonKey(
    
    name: r'balanceDueAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? balanceDueAt;



      /// How the balance is paid: `online` or `cod` (cash); null until chosen.
  @JsonKey(
    
    name: r'balanceMethod',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionBalanceMethod.unknownDefaultOpenApi,
  )


  final OccasionBalanceMethod? balanceMethod;



      /// `[deposit, balance]`, or `[full]` once paid in full; empty until quoted.
  @JsonKey(
    
    name: r'payments',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionPaymentPartResponseDto> payments;



      /// What has been paid, halalas: the `paid` parts of `payments` less what was refunded of them. 0 before the first payment.
  @JsonKey(
    
    name: r'paidHalalas',
    required: true,
    includeIfNull: false,
  )


  final int paidHalalas;



      /// The `balance` part’s `status` in `payments`; null without a balance part (paid in full, or not quoted yet).
  @JsonKey(
    
    name: r'balanceStatus',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionPaymentPartStatus.unknownDefaultOpenApi,
  )


  final OccasionPaymentPartStatus? balanceStatus;



      /// The methods for the next payable part; empty when none is payable. Clients filter nothing.
  @JsonKey(
    
    name: r'paymentMethods',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionPaymentMethod> paymentMethods;



      /// The order’s refunds, and the whole refund of a payment captured late (to its card), oldest first; empty while nothing is paid.
  @JsonKey(
    
    name: r'refunds',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionRefundResponseDto> refunds;



      /// What cancelling now would refund, halalas: 0 before any payment; null when the customer can’t cancel.
  @JsonKey(
    
    name: r'refundOnCancelHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? refundOnCancelHalalas;



      /// What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionCustomerAction> allowedActions;



      /// The order made at the first payment; null before.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: true,
  )


  final String? orderId;



      /// That order’s number; null before.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: true,
  )


  final String? orderNumber;



      /// Who cancelled it: `customer`, `admin` (a rejection) or `system`; null unless cancelled.
  @JsonKey(
    
    name: r'cancelledBy',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionActorType.unknownDefaultOpenApi,
  )


  final OccasionActorType? cancelledBy;



      /// Why it was cancelled or rejected; null when not given.
  @JsonKey(
    
    name: r'cancelReason',
    required: true,
    includeIfNull: true,
  )


  final String? cancelReason;



      /// What happened to it, oldest first («سجل الطلب»).
  @JsonKey(
    
    name: r'timeline',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionTimelineEntryResponseDto> timeline;



      /// When it was sent (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it last changed (UTC).
  @JsonKey(
    
    name: r'updatedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime updatedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.type == type &&
      other.summary == summary &&
      other.hostName == hostName &&
      other.guestCount == guestCount &&
      other.carcasses == carcasses &&
      other.eventDate == eventDate &&
      other.window == window &&
      other.fulfilment == fulfilment &&
      other.address == address &&
      other.city == city &&
      other.pickupPoint == pickupPoint &&
      other.locationNote == locationNote &&
      other.notes == notes &&
      other.lines == lines &&
      other.breakdown == breakdown &&
      other.estimateHalalas == estimateHalalas &&
      other.quotedHalalas == quotedHalalas &&
      other.totalHalalas == totalHalalas &&
      other.vatHalalas == vatHalalas &&
      other.reviewReason == reviewReason &&
      other.changeRequestNote == changeRequestNote &&
      other.quote == quote &&
      other.quoteExpiresAt == quoteExpiresAt &&
      other.depositPct == depositPct &&
      other.depositHalalas == depositHalalas &&
      other.balanceHalalas == balanceHalalas &&
      other.linkedAnimal == linkedAnimal &&
      other.prepaidHalalas == prepaidHalalas &&
      other.depositDueHalalas == depositDueHalalas &&
      other.balanceDueHalalas == balanceDueHalalas &&
      other.balanceOpensAt == balanceOpensAt &&
      other.balanceDueAt == balanceDueAt &&
      other.balanceMethod == balanceMethod &&
      other.payments == payments &&
      other.paidHalalas == paidHalalas &&
      other.balanceStatus == balanceStatus &&
      other.paymentMethods == paymentMethods &&
      other.refunds == refunds &&
      other.refundOnCancelHalalas == refundOnCancelHalalas &&
      other.allowedActions == allowedActions &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.cancelledBy == cancelledBy &&
      other.cancelReason == cancelReason &&
      other.timeline == timeline &&
      other.createdAt == createdAt &&
      other.updatedAt == updatedAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        type.hashCode +
        summary.hashCode +
        hostName.hashCode +
        (guestCount == null ? 0 : guestCount.hashCode) +
        carcasses.hashCode +
        eventDate.hashCode +
        window.hashCode +
        fulfilment.hashCode +
        (address == null ? 0 : address.hashCode) +
        (city == null ? 0 : city.hashCode) +
        (pickupPoint == null ? 0 : pickupPoint.hashCode) +
        (locationNote == null ? 0 : locationNote.hashCode) +
        (notes == null ? 0 : notes.hashCode) +
        lines.hashCode +
        breakdown.hashCode +
        estimateHalalas.hashCode +
        (quotedHalalas == null ? 0 : quotedHalalas.hashCode) +
        totalHalalas.hashCode +
        vatHalalas.hashCode +
        (reviewReason == null ? 0 : reviewReason.hashCode) +
        (changeRequestNote == null ? 0 : changeRequestNote.hashCode) +
        (quote == null ? 0 : quote.hashCode) +
        (quoteExpiresAt == null ? 0 : quoteExpiresAt.hashCode) +
        (depositPct == null ? 0 : depositPct.hashCode) +
        (depositHalalas == null ? 0 : depositHalalas.hashCode) +
        (balanceHalalas == null ? 0 : balanceHalalas.hashCode) +
        (linkedAnimal == null ? 0 : linkedAnimal.hashCode) +
        prepaidHalalas.hashCode +
        (depositDueHalalas == null ? 0 : depositDueHalalas.hashCode) +
        (balanceDueHalalas == null ? 0 : balanceDueHalalas.hashCode) +
        (balanceOpensAt == null ? 0 : balanceOpensAt.hashCode) +
        (balanceDueAt == null ? 0 : balanceDueAt.hashCode) +
        (balanceMethod == null ? 0 : balanceMethod.hashCode) +
        payments.hashCode +
        paidHalalas.hashCode +
        (balanceStatus == null ? 0 : balanceStatus.hashCode) +
        paymentMethods.hashCode +
        refunds.hashCode +
        (refundOnCancelHalalas == null ? 0 : refundOnCancelHalalas.hashCode) +
        allowedActions.hashCode +
        (orderId == null ? 0 : orderId.hashCode) +
        (orderNumber == null ? 0 : orderNumber.hashCode) +
        (cancelledBy == null ? 0 : cancelledBy.hashCode) +
        (cancelReason == null ? 0 : cancelReason.hashCode) +
        timeline.hashCode +
        createdAt.hashCode +
        updatedAt.hashCode;

  factory OccasionResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

