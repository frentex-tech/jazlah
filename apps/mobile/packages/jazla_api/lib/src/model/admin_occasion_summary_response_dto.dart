//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/admin_occasion_customer_response_dto.dart';
import 'package:jazla_api/src/model/occasion_review_reason.dart';
import 'package:jazla_api/src/model/occasion_type_ref_response_dto.dart';
import 'package:jazla_api/src/model/occasion_request_status.dart';
import 'package:jazla_api/src/model/occasion_fulfilment.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_occasion_summary_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminOccasionSummaryResponseDto {
  /// Returns a new [AdminOccasionSummaryResponseDto] instance.
  AdminOccasionSummaryResponseDto({

    required  this.id,

    required  this.number,

    required  this.status,

    required  this.reviewReason,

    required  this.type,

    required  this.customer,

    required  this.summary,

    required  this.carcasses,

    required  this.eventDate,

    required  this.fulfilment,

    required  this.city,

    required  this.totalHalalas,

    required  this.quoteExpiresAt,

    required  this.balanceOverdue,

    required  this.orderNumber,

    required  this.createdAt,
  });

      /// The request (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The request number.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// Where the request is.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionRequestStatus.unknownDefaultOpenApi,
  )


  final OccasionRequestStatus status;



      /// Why it needed an admin quote; null when quoted automatically.
  @JsonKey(
    
    name: r'reviewReason',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionReviewReason.unknownDefaultOpenApi,
  )


  final OccasionReviewReason? reviewReason;



      /// The occasion.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  )


  final OccasionTypeRefResponseDto type;



      /// Who made it.
  @JsonKey(
    
    name: r'customer',
    required: true,
    includeIfNull: false,
  )


  final AdminOccasionCustomerResponseDto customer;



      /// The lines in short (`8 × حري كبير`).
  @JsonKey(
    
    name: r'summary',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto summary;



      /// Carcasses in all.
  @JsonKey(
    
    name: r'carcasses',
    required: true,
    includeIfNull: false,
  )


  final int carcasses;



      /// The event day (Riyadh).
  @JsonKey(
    
    name: r'eventDate',
    required: true,
    includeIfNull: false,
  )


  final DateTime eventDate;



      /// Delivered, or collected.
  @JsonKey(
    
    name: r'fulfilment',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionFulfilment.unknownDefaultOpenApi,
  )


  final OccasionFulfilment fulfilment;



      /// The delivery city, as the customer wrote it (the same text in both languages); null for pickup or without a city.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? city;



      /// The quote, or the estimate while `needs_quote`, in halalas.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// When the quote expires (UTC); null while `needs_quote`.
  @JsonKey(
    
    name: r'quoteExpiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? quoteExpiresAt;



      /// Whether the balance is past due: `deposit_paid`, marked overdue at `balanceDueAt`.
  @JsonKey(
    
    name: r'balanceOverdue',
    required: true,
    includeIfNull: false,
  )


  final bool balanceOverdue;



      /// The order number; null before the first payment.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: true,
  )


  final String? orderNumber;



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminOccasionSummaryResponseDto &&
      other.id == id &&
      other.number == number &&
      other.status == status &&
      other.reviewReason == reviewReason &&
      other.type == type &&
      other.customer == customer &&
      other.summary == summary &&
      other.carcasses == carcasses &&
      other.eventDate == eventDate &&
      other.fulfilment == fulfilment &&
      other.city == city &&
      other.totalHalalas == totalHalalas &&
      other.quoteExpiresAt == quoteExpiresAt &&
      other.balanceOverdue == balanceOverdue &&
      other.orderNumber == orderNumber &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        status.hashCode +
        (reviewReason == null ? 0 : reviewReason.hashCode) +
        type.hashCode +
        customer.hashCode +
        summary.hashCode +
        carcasses.hashCode +
        eventDate.hashCode +
        fulfilment.hashCode +
        (city == null ? 0 : city.hashCode) +
        totalHalalas.hashCode +
        (quoteExpiresAt == null ? 0 : quoteExpiresAt.hashCode) +
        balanceOverdue.hashCode +
        (orderNumber == null ? 0 : orderNumber.hashCode) +
        createdAt.hashCode;

  factory AdminOccasionSummaryResponseDto.fromJson(Map<String, dynamic> json) => _$AdminOccasionSummaryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminOccasionSummaryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

