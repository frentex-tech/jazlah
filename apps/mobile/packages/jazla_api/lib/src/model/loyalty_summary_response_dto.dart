//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'loyalty_summary_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LoyaltySummaryResponseDto {
  /// Returns a new [LoyaltySummaryResponseDto] instance.
  LoyaltySummaryResponseDto({

    required  this.issuedPoints,

    required  this.redeemedPoints,

    required  this.expiredPoints,

    required  this.outstandingPoints,

    required  this.outstandingValueHalalas,

    required  this.membersCount,
  });

      /// Points added ever (earn, bonus, admin credit).
  @JsonKey(
    
    name: r'issuedPoints',
    required: true,
    includeIfNull: false,
  )


  final int issuedPoints;



      /// Points redeemed ever, net of reversals.
  @JsonKey(
    
    name: r'redeemedPoints',
    required: true,
    includeIfNull: false,
  )


  final int redeemedPoints;



      /// Points expired ever.
  @JsonKey(
    
    name: r'expiredPoints',
    required: true,
    includeIfNull: false,
  )


  final int expiredPoints;



      /// Points customers hold now.
  @JsonKey(
    
    name: r'outstandingPoints',
    required: true,
    includeIfNull: false,
  )


  final int outstandingPoints;



      /// What the outstanding points are worth at today’s rate, in halalas (the platform’s liability).
  @JsonKey(
    
    name: r'outstandingValueHalalas',
    required: true,
    includeIfNull: false,
  )


  final int outstandingValueHalalas;



      /// Customers holding at least one point.
  @JsonKey(
    
    name: r'membersCount',
    required: true,
    includeIfNull: false,
  )


  final int membersCount;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LoyaltySummaryResponseDto &&
      other.issuedPoints == issuedPoints &&
      other.redeemedPoints == redeemedPoints &&
      other.expiredPoints == expiredPoints &&
      other.outstandingPoints == outstandingPoints &&
      other.outstandingValueHalalas == outstandingValueHalalas &&
      other.membersCount == membersCount;

    @override
    int get hashCode =>
        issuedPoints.hashCode +
        redeemedPoints.hashCode +
        expiredPoints.hashCode +
        outstandingPoints.hashCode +
        outstandingValueHalalas.hashCode +
        membersCount.hashCode;

  factory LoyaltySummaryResponseDto.fromJson(Map<String, dynamic> json) => _$LoyaltySummaryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LoyaltySummaryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

