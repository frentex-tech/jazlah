//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_booking_status.dart';
import 'package:jazla_api/src/model/visit_booking_customer_action.dart';
import 'package:jazla_api/src/model/payment_response_dto.dart';
import 'package:jazla_api/src/model/visit_booking_animal_response_dto.dart';
import 'package:jazla_api/src/model/visit_booking_vendor_response_dto.dart';
import 'package:jazla_api/src/model/visit_farm_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_booking_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitBookingResponseDto {
  /// Returns a new [VisitBookingResponseDto] instance.
  VisitBookingResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.date,

    required  this.start,

    required  this.end,

    required  this.startsAt,

    required  this.endsAt,

    required  this.visitors,

    required  this.feeHalalas,

    required  this.feeCreditAvailable,

    required  this.feeCreditHalalas,

    required  this.paidWith,

    required  this.feePaidAt,

    required  this.cancelledBy,

    required  this.cancelReason,

    required  this.refundHalalas,

    required  this.refundStatus,

    required  this.bookedAt,

    required  this.checkedInAt,

    required  this.completedAt,

    required  this.cancelledAt,

    required  this.noShowAt,

    required  this.createdAt,

    required  this.vendor,

    required  this.farm,

    required  this.payment,

    required  this.paymentExpiresAt,

    required  this.freeCancelUntil,

    required  this.allowedActions,

     this.animals,
  });

      /// The booking.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The booking number people quote, `VS-<n>` from 1001.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// «بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: VisitBookingStatus.unknownDefaultOpenApi,
  )


  final VisitBookingStatus status;



      /// The visit day (Riyadh).
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// The slot start, `HH:mm` Riyadh.
  @JsonKey(
    
    name: r'start',
    required: true,
    includeIfNull: false,
  )


  final String start;



      /// The slot end, `HH:mm` Riyadh.
  @JsonKey(
    
    name: r'end',
    required: true,
    includeIfNull: false,
  )


  final String end;



      /// When the slot starts (UTC instant).
  @JsonKey(
    
    name: r'startsAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime startsAt;



      /// When the slot ends (UTC instant).
  @JsonKey(
    
    name: r'endsAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime endsAt;



      /// Visitors; each takes a seat.
  @JsonKey(
    
    name: r'visitors',
    required: true,
    includeIfNull: false,
  )


  final num visitors;



      /// The visit fee in halalas, copied when booked; 0 is free.
  @JsonKey(
    
    name: r'feeHalalas',
    required: true,
    includeIfNull: false,
  )


  final num feeHalalas;



      /// Whether the fee may come off an animal registered from this visit, copied when booked.
  @JsonKey(
    
    name: r'feeCreditAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool feeCreditAvailable;



      /// What an animal registered from this booking may take off its price: the fee when credit is allowed, it was paid and not refunded, and the booking is `checked_in` or `completed`; 0 once an animal took it (even one cancelled since), and otherwise.
  @JsonKey(
    
    name: r'feeCreditHalalas',
    required: true,
    includeIfNull: false,
  )


  final num feeCreditHalalas;



      /// How the fee was paid; null when free or not paid yet.
  @JsonKey(
    
    name: r'paidWith',
    required: true,
    includeIfNull: true,
  unknownEnumValue: VisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi,
  )


  final VisitBookingResponseDtoPaidWithEnum? paidWith;



      /// When the fee was paid; null when not.
  @JsonKey(
    
    name: r'feePaidAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? feePaidAt;



      /// Who cancelled; null unless `cancelled`.
  @JsonKey(
    
    name: r'cancelledBy',
    required: true,
    includeIfNull: true,
  unknownEnumValue: VisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi,
  )


  final VisitBookingResponseDtoCancelledByEnum? cancelledBy;



      /// The vendor’s reason, or the customer’s optional one.
  @JsonKey(
    
    name: r'cancelReason',
    required: true,
    includeIfNull: true,
  )


  final String? cancelReason;



      /// Set on `cancelled` and `expired`: halalas owed back (0 when none); null otherwise.
  @JsonKey(
    
    name: r'refundHalalas',
    required: true,
    includeIfNull: true,
  )


  final num? refundHalalas;



      /// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
  @JsonKey(
    
    name: r'refundStatus',
    required: true,
    includeIfNull: true,
  unknownEnumValue: VisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi,
  )


  final VisitBookingResponseDtoRefundStatusEnum? refundStatus;



      /// When it became `booked`; null before.
  @JsonKey(
    
    name: r'bookedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? bookedAt;



      /// When the vendor checked the visitors in.
  @JsonKey(
    
    name: r'checkedInAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? checkedInAt;



      /// When it became `completed`.
  @JsonKey(
    
    name: r'completedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? completedAt;



      /// When it was cancelled.
  @JsonKey(
    
    name: r'cancelledAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? cancelledAt;



      /// When it became `no_show`.
  @JsonKey(
    
    name: r'noShowAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? noShowAt;



      /// When the customer booked.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// The vendor visited.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: false,
  )


  final VisitBookingVendorResponseDto vendor;



      /// The vendor’s farm now, with its arrival notes; `phone` only while the booking is `pending_payment`, `booked` or `checked_in`. Null only if the vendor removed the farm later.
  @JsonKey(
    
    name: r'farm',
    required: true,
    includeIfNull: true,
  )


  final VisitFarmResponseDto? farm;



      /// The latest online attempt; null for a free or wallet booking. While `pending_payment`, `nextAction.redirectUrl` opens the hosted page.
  @JsonKey(
    
    name: r'payment',
    required: true,
    includeIfNull: true,
  )


  final PaymentResponseDto? payment;



      /// Until when the seats are held for the payment; set only while `pending_payment`.
  @JsonKey(
    
    name: r'paymentExpiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? paymentExpiresAt;



      /// A cancel until then refunds the whole fee (`startsAt` − 24 h).
  @JsonKey(
    
    name: r'freeCancelUntil',
    required: true,
    includeIfNull: false,
  )


  final DateTime freeCancelUntil;



      /// What the customer can do now.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<VisitBookingCustomerAction> allowedActions;



      /// The animals registered from this booking, oldest first, cancelled ones included; `[]` before any. Always sent on the booking detail; absent in list rows. Optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'animals',
    required: false,
    includeIfNull: false,
  )


  final List<VisitBookingAnimalResponseDto>? animals;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitBookingResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.date == date &&
      other.start == start &&
      other.end == end &&
      other.startsAt == startsAt &&
      other.endsAt == endsAt &&
      other.visitors == visitors &&
      other.feeHalalas == feeHalalas &&
      other.feeCreditAvailable == feeCreditAvailable &&
      other.feeCreditHalalas == feeCreditHalalas &&
      other.paidWith == paidWith &&
      other.feePaidAt == feePaidAt &&
      other.cancelledBy == cancelledBy &&
      other.cancelReason == cancelReason &&
      other.refundHalalas == refundHalalas &&
      other.refundStatus == refundStatus &&
      other.bookedAt == bookedAt &&
      other.checkedInAt == checkedInAt &&
      other.completedAt == completedAt &&
      other.cancelledAt == cancelledAt &&
      other.noShowAt == noShowAt &&
      other.createdAt == createdAt &&
      other.vendor == vendor &&
      other.farm == farm &&
      other.payment == payment &&
      other.paymentExpiresAt == paymentExpiresAt &&
      other.freeCancelUntil == freeCancelUntil &&
      other.allowedActions == allowedActions &&
      other.animals == animals;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        date.hashCode +
        start.hashCode +
        end.hashCode +
        startsAt.hashCode +
        endsAt.hashCode +
        visitors.hashCode +
        feeHalalas.hashCode +
        feeCreditAvailable.hashCode +
        feeCreditHalalas.hashCode +
        (paidWith == null ? 0 : paidWith.hashCode) +
        (feePaidAt == null ? 0 : feePaidAt.hashCode) +
        (cancelledBy == null ? 0 : cancelledBy.hashCode) +
        (cancelReason == null ? 0 : cancelReason.hashCode) +
        (refundHalalas == null ? 0 : refundHalalas.hashCode) +
        (refundStatus == null ? 0 : refundStatus.hashCode) +
        (bookedAt == null ? 0 : bookedAt.hashCode) +
        (checkedInAt == null ? 0 : checkedInAt.hashCode) +
        (completedAt == null ? 0 : completedAt.hashCode) +
        (cancelledAt == null ? 0 : cancelledAt.hashCode) +
        (noShowAt == null ? 0 : noShowAt.hashCode) +
        createdAt.hashCode +
        vendor.hashCode +
        (farm == null ? 0 : farm.hashCode) +
        (payment == null ? 0 : payment.hashCode) +
        (paymentExpiresAt == null ? 0 : paymentExpiresAt.hashCode) +
        freeCancelUntil.hashCode +
        allowedActions.hashCode +
        animals.hashCode;

  factory VisitBookingResponseDto.fromJson(Map<String, dynamic> json) => _$VisitBookingResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitBookingResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// How the fee was paid; null when free or not paid yet.
enum VisitBookingResponseDtoPaidWithEnum {
    /// How the fee was paid; null when free or not paid yet.
@JsonValue(r'mada')
mada(r'mada'),
    /// How the fee was paid; null when free or not paid yet.
@JsonValue(r'card')
card(r'card'),
    /// How the fee was paid; null when free or not paid yet.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// How the fee was paid; null when free or not paid yet.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const VisitBookingResponseDtoPaidWithEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Who cancelled; null unless `cancelled`.
enum VisitBookingResponseDtoCancelledByEnum {
    /// Who cancelled; null unless `cancelled`.
@JsonValue(r'customer')
customer(r'customer'),
    /// Who cancelled; null unless `cancelled`.
@JsonValue(r'vendor')
vendor(r'vendor'),
    /// Who cancelled; null unless `cancelled`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const VisitBookingResponseDtoCancelledByEnum(this.value);

final String value;

@override
String toString() => value;
}


/// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
enum VisitBookingResponseDtoRefundStatusEnum {
    /// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
@JsonValue(r'pending')
pending(r'pending'),
    /// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
@JsonValue(r'refunded')
refunded(r'refunded'),
    /// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const VisitBookingResponseDtoRefundStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


