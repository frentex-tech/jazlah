//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_booking_status.dart';
import 'package:jazla_api/src/model/visit_booking_vendor_action.dart';
import 'package:jazla_api/src/model/payment_response_dto.dart';
import 'package:jazla_api/src/model/visit_booking_animal_response_dto.dart';
import 'package:jazla_api/src/model/visit_booking_vendor_response_dto.dart';
import 'package:jazla_api/src/model/visit_booking_customer_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_visit_booking_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminVisitBookingResponseDto {
  /// Returns a new [AdminVisitBookingResponseDto] instance.
  AdminVisitBookingResponseDto({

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

    required  this.customer,

    required  this.feePaid,

    required  this.allowedActions,

     this.animals,

    required  this.vendor,

    required  this.payment,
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
  unknownEnumValue: AdminVisitBookingResponseDtoPaidWithEnum.unknownDefaultOpenApi,
  )


  final AdminVisitBookingResponseDtoPaidWithEnum? paidWith;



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
  unknownEnumValue: AdminVisitBookingResponseDtoCancelledByEnum.unknownDefaultOpenApi,
  )


  final AdminVisitBookingResponseDtoCancelledByEnum? cancelledBy;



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
  unknownEnumValue: AdminVisitBookingResponseDtoRefundStatusEnum.unknownDefaultOpenApi,
  )


  final AdminVisitBookingResponseDtoRefundStatusEnum? refundStatus;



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



      /// Who booked.
  @JsonKey(
    
    name: r'customer',
    required: true,
    includeIfNull: false,
  )


  final VisitBookingCustomerResponseDto customer;



      /// Whether the fee was paid, even if refunded later (`refundStatus` shows that).
  @JsonKey(
    
    name: r'feePaid',
    required: true,
    includeIfNull: false,
  )


  final bool feePaid;



      /// What the vendor can do now; always empty in the admin view.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<VisitBookingVendorAction> allowedActions;



      /// The animals registered from this booking, oldest first, cancelled ones included; `[]` before any. Always sent on the booking detail; absent in list rows. Optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'animals',
    required: false,
    includeIfNull: false,
  )


  final List<VisitBookingAnimalResponseDto>? animals;



      /// The vendor visited.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: false,
  )


  final VisitBookingVendorResponseDto vendor;



      /// The latest online attempt; null for a free or wallet booking.
  @JsonKey(
    
    name: r'payment',
    required: true,
    includeIfNull: true,
  )


  final PaymentResponseDto? payment;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminVisitBookingResponseDto &&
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
      other.customer == customer &&
      other.feePaid == feePaid &&
      other.allowedActions == allowedActions &&
      other.animals == animals &&
      other.vendor == vendor &&
      other.payment == payment;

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
        customer.hashCode +
        feePaid.hashCode +
        allowedActions.hashCode +
        animals.hashCode +
        vendor.hashCode +
        (payment == null ? 0 : payment.hashCode);

  factory AdminVisitBookingResponseDto.fromJson(Map<String, dynamic> json) => _$AdminVisitBookingResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminVisitBookingResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// How the fee was paid; null when free or not paid yet.
enum AdminVisitBookingResponseDtoPaidWithEnum {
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

const AdminVisitBookingResponseDtoPaidWithEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Who cancelled; null unless `cancelled`.
enum AdminVisitBookingResponseDtoCancelledByEnum {
    /// Who cancelled; null unless `cancelled`.
@JsonValue(r'customer')
customer(r'customer'),
    /// Who cancelled; null unless `cancelled`.
@JsonValue(r'vendor')
vendor(r'vendor'),
    /// Who cancelled; null unless `cancelled`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminVisitBookingResponseDtoCancelledByEnum(this.value);

final String value;

@override
String toString() => value;
}


/// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
enum AdminVisitBookingResponseDtoRefundStatusEnum {
    /// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
@JsonValue(r'pending')
pending(r'pending'),
    /// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
@JsonValue(r'refunded')
refunded(r'refunded'),
    /// `pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminVisitBookingResponseDtoRefundStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


