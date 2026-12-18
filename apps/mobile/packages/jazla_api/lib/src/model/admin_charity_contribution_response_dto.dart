//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/charity_contribution_status.dart';
import 'package:jazla_api/src/model/charity_intention.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_charity_contribution_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminCharityContributionResponseDto {
  /// Returns a new [AdminCharityContributionResponseDto] instance.
  AdminCharityContributionResponseDto({

    required  this.id,

    required  this.customerId,

    required  this.customerName,

    required  this.shares,

    required  this.amountHalalas,

    required  this.intention,

    required  this.onBehalfOf,

    required  this.status,

    required  this.paidAt,

    required  this.createdAt,
  });

      /// The contribution (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The customer (UUID).
  @JsonKey(
    
    name: r'customerId',
    required: true,
    includeIfNull: false,
  )


  final String customerId;



      /// The customer’s name; null if they have none or deleted the account.
  @JsonKey(
    
    name: r'customerName',
    required: true,
    includeIfNull: true,
  )


  final String? customerName;



      /// How many shares.
  @JsonKey(
    
    name: r'shares',
    required: true,
    includeIfNull: false,
  )


  final int shares;



      /// What it cost, in halalas.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// The intention.
  @JsonKey(
    
    name: r'intention',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CharityIntention.unknownDefaultOpenApi,
  )


  final CharityIntention intention;



      /// Whom it is for; null with `self`.
  @JsonKey(
    
    name: r'onBehalfOf',
    required: true,
    includeIfNull: true,
  )


  final String? onBehalfOf;



      /// Where its payment is.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CharityContributionStatus.unknownDefaultOpenApi,
  )


  final CharityContributionStatus status;



      /// When it was paid (UTC); null before.
  @JsonKey(
    
    name: r'paidAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? paidAt;



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminCharityContributionResponseDto &&
      other.id == id &&
      other.customerId == customerId &&
      other.customerName == customerName &&
      other.shares == shares &&
      other.amountHalalas == amountHalalas &&
      other.intention == intention &&
      other.onBehalfOf == onBehalfOf &&
      other.status == status &&
      other.paidAt == paidAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        customerId.hashCode +
        (customerName == null ? 0 : customerName.hashCode) +
        shares.hashCode +
        amountHalalas.hashCode +
        intention.hashCode +
        (onBehalfOf == null ? 0 : onBehalfOf.hashCode) +
        status.hashCode +
        (paidAt == null ? 0 : paidAt.hashCode) +
        createdAt.hashCode;

  factory AdminCharityContributionResponseDto.fromJson(Map<String, dynamic> json) => _$AdminCharityContributionResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminCharityContributionResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

