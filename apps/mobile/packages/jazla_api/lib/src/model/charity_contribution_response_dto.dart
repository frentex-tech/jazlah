//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/charity_contribution_status.dart';
import 'package:jazla_api/src/model/charity_intention.dart';
import 'package:jazla_api/src/model/charity_sacrifice_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'charity_contribution_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharityContributionResponseDto {
  /// Returns a new [CharityContributionResponseDto] instance.
  CharityContributionResponseDto({

    required  this.id,

    required  this.sacrifice,

    required  this.shares,

    required  this.amountHalalas,

    required  this.intention,

    required  this.onBehalfOf,

    required  this.status,

    required  this.paidAt,

    required  this.expiresAt,

    required  this.createdAt,
  });

      /// The contribution (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The sacrifice, with its proof once executed («صدقاتي والتوثيق»).
  @JsonKey(
    
    name: r'sacrifice',
    required: true,
    includeIfNull: false,
  )


  final CharitySacrificeResponseDto sacrifice;



      /// How many shares.
  @JsonKey(
    
    name: r'shares',
    required: true,
    includeIfNull: false,
  )


  final int shares;



      /// What it costs, in halalas, VAT included.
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



      /// Where its payment is. Whether the sacrifice is executed is `sacrifice.status`.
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



      /// Until when an unpaid contribution holds its shares (UTC); null once paid or failed.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? expiresAt;



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharityContributionResponseDto &&
      other.id == id &&
      other.sacrifice == sacrifice &&
      other.shares == shares &&
      other.amountHalalas == amountHalalas &&
      other.intention == intention &&
      other.onBehalfOf == onBehalfOf &&
      other.status == status &&
      other.paidAt == paidAt &&
      other.expiresAt == expiresAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        sacrifice.hashCode +
        shares.hashCode +
        amountHalalas.hashCode +
        intention.hashCode +
        (onBehalfOf == null ? 0 : onBehalfOf.hashCode) +
        status.hashCode +
        (paidAt == null ? 0 : paidAt.hashCode) +
        (expiresAt == null ? 0 : expiresAt.hashCode) +
        createdAt.hashCode;

  factory CharityContributionResponseDto.fromJson(Map<String, dynamic> json) => _$CharityContributionResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharityContributionResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

