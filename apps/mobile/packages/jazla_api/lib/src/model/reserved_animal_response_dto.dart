//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/reserved_animal_size_response_dto.dart';
import 'package:jazla_api/src/model/reserved_animal_order_response_dto.dart';
import 'package:jazla_api/src/model/reserved_animal_cancel_reason.dart';
import 'package:jazla_api/src/model/reserved_animal_customer_action.dart';
import 'package:jazla_api/src/model/animal_refund_status.dart';
import 'package:jazla_api/src/model/reserved_animal_photo_response_dto.dart';
import 'package:jazla_api/src/model/payment_response_dto.dart';
import 'package:jazla_api/src/model/reserved_animal_vendor_response_dto.dart';
import 'package:jazla_api/src/model/reserved_animal_product_response_dto.dart';
import 'package:jazla_api/src/model/payment_method_list_response_dto.dart';
import 'package:jazla_api/src/model/reserved_animal_status.dart';
import 'package:jazla_api/src/model/animal_deposit_method.dart';
import 'package:json_annotation/json_annotation.dart';

part 'reserved_animal_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReservedAnimalResponseDto {
  /// Returns a new [ReservedAnimalResponseDto] instance.
  ReservedAnimalResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.bookingId,

    required  this.vendor,

    required  this.product,

    required  this.size,

    required  this.tagNumber,

    required  this.weightKg,

    required  this.ageMonths,

    required  this.photo,

    required  this.agreedPriceHalalas,

    required  this.depositHalalas,

    required  this.visitFeeCreditHalalas,

    required  this.remainingBeforeFeesHalalas,

    required  this.depositDueAt,

    required  this.depositPayment,

    required  this.depositPaidWith,

    required  this.paymentPending,

    required  this.refundStatus,

    required  this.paymentMethods,

    required  this.order,

    required  this.occasionRequestId,

    required  this.cancelReason,

    required  this.cancelNote,

    required  this.allowedActions,

    required  this.registeredAt,

    required  this.depositPaidAt,

    required  this.scheduledAt,

    required  this.slaughteredAt,

    required  this.cancelledAt,

    required  this.updatedAt,
  });

      /// The animal (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// A readable reference: `AN-` and 6 digits, sequential.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// `reserved` (deposit due), `deposit_paid`, `scheduled` (an order exists), `linked_occasion`, `slaughtered` or `cancelled`; the last two are final.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ReservedAnimalStatus.unknownDefaultOpenApi,
  )


  final ReservedAnimalStatus status;



      /// The visit booking (UUID) it was chosen in.
  @JsonKey(
    
    name: r'bookingId',
    required: true,
    includeIfNull: false,
  )


  final String bookingId;



      /// The vendor (farm).
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: false,
  )


  final ReservedAnimalVendorResponseDto vendor;



      /// The carcass product.
  @JsonKey(
    
    name: r'product',
    required: true,
    includeIfNull: false,
  )


  final ReservedAnimalProductResponseDto product;



      /// The size.
  @JsonKey(
    
    name: r'size',
    required: true,
    includeIfNull: false,
  )


  final ReservedAnimalSizeResponseDto size;



      /// The ear tag number.
  @JsonKey(
    
    name: r'tagNumber',
    required: true,
    includeIfNull: false,
  )


  final String tagNumber;



      /// The weight in kg, one decimal; null when the vendor didn’t enter it.
  @JsonKey(
    
    name: r'weightKg',
    required: true,
    includeIfNull: true,
  )


  final num? weightKg;



      /// The age in months; null when the vendor didn’t enter it.
  @JsonKey(
    
    name: r'ageMonths',
    required: true,
    includeIfNull: true,
  )


  final int? ageMonths;



      /// The photo; null without one.
  @JsonKey(
    
    name: r'photo',
    required: true,
    includeIfNull: true,
  )


  final ReservedAnimalPhotoResponseDto? photo;



      /// The agreed price in halalas, VAT included; it includes slaughter and cutting.
  @JsonKey(
    
    name: r'agreedPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int agreedPriceHalalas;



      /// The deposit in halalas; 0 when there is no deposit step.
  @JsonKey(
    
    name: r'depositHalalas',
    required: true,
    includeIfNull: false,
  )


  final int depositHalalas;



      /// The visit fee credited to this animal, in halalas, fixed at registration: only the first live animal of a booking takes it, capped at agreed − deposit; else 0.
  @JsonKey(
    
    name: r'visitFeeCreditHalalas',
    required: true,
    includeIfNull: false,
  )


  final int visitFeeCreditHalalas;



      /// agreed − deposit − credit, never below 0, in halalas; packaging and delivery come on top when it is scheduled.
  @JsonKey(
    
    name: r'remainingBeforeFeesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int remainingBeforeFeesHalalas;



      /// When an unpaid deposit expires and the animal is cancelled (UTC); null with no deposit step.
  @JsonKey(
    
    name: r'depositDueAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? depositDueAt;



      /// The latest deposit payment attempt; null before any, and for a wallet deposit.
  @JsonKey(
    
    name: r'depositPayment',
    required: true,
    includeIfNull: true,
  )


  final PaymentResponseDto? depositPayment;



      /// How the deposit was paid; null before it is paid. A wallet deposit has no payment record.
  @JsonKey(
    
    name: r'depositPaidWith',
    required: true,
    includeIfNull: true,
  unknownEnumValue: AnimalDepositMethod.unknownDefaultOpenApi,
  )


  final AnimalDepositMethod? depositPaidWith;



      /// True while the deposit payment is `initiated`: show «جاري تأكيد الدفع» / \"Confirming your payment\".
  @JsonKey(
    
    name: r'paymentPending',
    required: true,
    includeIfNull: false,
  )


  final bool paymentPending;



      /// The refund of a paid deposit after a vendor cancel: `pending` until a card refund is confirmed, `refunded` once done; else null.
  @JsonKey(
    
    name: r'refundStatus',
    required: true,
    includeIfNull: true,
  unknownEnumValue: AnimalRefundStatus.unknownDefaultOpenApi,
  )


  final AnimalRefundStatus? refundStatus;



      /// The deposit’s methods (`mada`, `card`, and `wallet` while the wallet is on, unavailable with INSUFFICIENT_BALANCE below the deposit), `totalHalalas` = the deposit; null unless `reserved`.
  @JsonKey(
    
    name: r'paymentMethods',
    required: true,
    includeIfNull: true,
  )


  final PaymentMethodListResponseDto? paymentMethods;



      /// The current schedule order; null when there is none.
  @JsonKey(
    
    name: r'order',
    required: true,
    includeIfNull: true,
  )


  final ReservedAnimalOrderResponseDto? order;



      /// The linked occasion request (UUID) while `linked_occasion`; else null.
  @JsonKey(
    
    name: r'occasionRequestId',
    required: true,
    includeIfNull: true,
  )


  final String? occasionRequestId;



      /// Why it was cancelled (`deposit_expired`, `customer_cancelled`, `vendor_cancelled`); null unless `cancelled`.
  @JsonKey(
    
    name: r'cancelReason',
    required: true,
    includeIfNull: true,
  unknownEnumValue: ReservedAnimalCancelReason.unknownDefaultOpenApi,
  )


  final ReservedAnimalCancelReason? cancelReason;



      /// The vendor’s note on a vendor cancel; else null.
  @JsonKey(
    
    name: r'cancelNote',
    required: true,
    includeIfNull: true,
  )


  final String? cancelNote;



      /// What the customer can do now, in display order, computed on the server: show only these.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<ReservedAnimalCustomerAction> allowedActions;



      /// When the vendor registered it (UTC).
  @JsonKey(
    
    name: r'registeredAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime registeredAt;



      /// When the deposit was paid (UTC); null before.
  @JsonKey(
    
    name: r'depositPaidAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? depositPaidAt;



      /// When it was last scheduled (UTC); null before.
  @JsonKey(
    
    name: r'scheduledAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? scheduledAt;



      /// When it was slaughtered (UTC); null before.
  @JsonKey(
    
    name: r'slaughteredAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? slaughteredAt;



      /// When it was cancelled (UTC); null unless cancelled.
  @JsonKey(
    
    name: r'cancelledAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? cancelledAt;



      /// When it last changed (UTC).
  @JsonKey(
    
    name: r'updatedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime updatedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReservedAnimalResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.bookingId == bookingId &&
      other.vendor == vendor &&
      other.product == product &&
      other.size == size &&
      other.tagNumber == tagNumber &&
      other.weightKg == weightKg &&
      other.ageMonths == ageMonths &&
      other.photo == photo &&
      other.agreedPriceHalalas == agreedPriceHalalas &&
      other.depositHalalas == depositHalalas &&
      other.visitFeeCreditHalalas == visitFeeCreditHalalas &&
      other.remainingBeforeFeesHalalas == remainingBeforeFeesHalalas &&
      other.depositDueAt == depositDueAt &&
      other.depositPayment == depositPayment &&
      other.depositPaidWith == depositPaidWith &&
      other.paymentPending == paymentPending &&
      other.refundStatus == refundStatus &&
      other.paymentMethods == paymentMethods &&
      other.order == order &&
      other.occasionRequestId == occasionRequestId &&
      other.cancelReason == cancelReason &&
      other.cancelNote == cancelNote &&
      other.allowedActions == allowedActions &&
      other.registeredAt == registeredAt &&
      other.depositPaidAt == depositPaidAt &&
      other.scheduledAt == scheduledAt &&
      other.slaughteredAt == slaughteredAt &&
      other.cancelledAt == cancelledAt &&
      other.updatedAt == updatedAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        bookingId.hashCode +
        vendor.hashCode +
        product.hashCode +
        size.hashCode +
        tagNumber.hashCode +
        (weightKg == null ? 0 : weightKg.hashCode) +
        (ageMonths == null ? 0 : ageMonths.hashCode) +
        (photo == null ? 0 : photo.hashCode) +
        agreedPriceHalalas.hashCode +
        depositHalalas.hashCode +
        visitFeeCreditHalalas.hashCode +
        remainingBeforeFeesHalalas.hashCode +
        (depositDueAt == null ? 0 : depositDueAt.hashCode) +
        (depositPayment == null ? 0 : depositPayment.hashCode) +
        (depositPaidWith == null ? 0 : depositPaidWith.hashCode) +
        paymentPending.hashCode +
        (refundStatus == null ? 0 : refundStatus.hashCode) +
        (paymentMethods == null ? 0 : paymentMethods.hashCode) +
        (order == null ? 0 : order.hashCode) +
        (occasionRequestId == null ? 0 : occasionRequestId.hashCode) +
        (cancelReason == null ? 0 : cancelReason.hashCode) +
        (cancelNote == null ? 0 : cancelNote.hashCode) +
        allowedActions.hashCode +
        registeredAt.hashCode +
        (depositPaidAt == null ? 0 : depositPaidAt.hashCode) +
        (scheduledAt == null ? 0 : scheduledAt.hashCode) +
        (slaughteredAt == null ? 0 : slaughteredAt.hashCode) +
        (cancelledAt == null ? 0 : cancelledAt.hashCode) +
        updatedAt.hashCode;

  factory ReservedAnimalResponseDto.fromJson(Map<String, dynamic> json) => _$ReservedAnimalResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReservedAnimalResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

