//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/points_bonus_action_response_dto.dart';
import 'package:jazla_api/src/model/loyalty_tier_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'points_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PointsResponseDto {
  /// Returns a new [PointsResponseDto] instance.
  PointsResponseDto({

    required  this.balancePoints,

    required  this.balanceValueHalalas,

    required  this.expiringPoints,

    required  this.expiringAt,

    required  this.tier,

    required  this.pointsPerRiyal,

    required  this.halalasPerPoint,

    required  this.minimumRedeemPoints,

    required  this.maxRedeemPercent,

    required  this.bonusActions,
  });

      /// The points balance; never below 0. Expired points are already out of it.
  @JsonKey(
    
    name: r'balancePoints',
    required: true,
    includeIfNull: false,
  )


  final int balancePoints;



      /// What the balance is worth at checkout now, in halalas (`balancePoints × halalasPerPoint`).
  @JsonKey(
    
    name: r'balanceValueHalalas',
    required: true,
    includeIfNull: false,
  )


  final int balanceValueHalalas;



      /// Points that expire within the next 30 days; 0 for none.
  @JsonKey(
    
    name: r'expiringPoints',
    required: true,
    includeIfNull: false,
  )


  final int expiringPoints;



      /// When the earliest of `expiringPoints` expire (UTC); null when `expiringPoints` is 0.
  @JsonKey(
    
    name: r'expiringAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? expiringAt;



      /// The tier and what the next one needs.
  @JsonKey(
    
    name: r'tier',
    required: true,
    includeIfNull: false,
  )


  final LoyaltyTierResponseDto tier;



      /// Points earned per riyal once an order is delivered or collected, on its subtotal after the coupon and points discounts, without the delivery fee: this × its halalas ÷ 100, rounded down once.
  @JsonKey(
    
    name: r'pointsPerRiyal',
    required: true,
    includeIfNull: false,
  )


  final int pointsPerRiyal;



      /// What one point is worth at checkout, in halalas.
  @JsonKey(
    
    name: r'halalasPerPoint',
    required: true,
    includeIfNull: false,
  )


  final int halalasPerPoint;



      /// The fewest points one order may redeem.
  @JsonKey(
    
    name: r'minimumRedeemPoints',
    required: true,
    includeIfNull: false,
  )


  final int minimumRedeemPoints;



      /// The most of an order’s total that points may pay, in percent (1 to 100).
  @JsonKey(
    
    name: r'maxRedeemPercent',
    required: true,
    includeIfNull: false,
  )


  final int maxRedeemPercent;



      /// The actions that earn bonus points (the rewards screen).
  @JsonKey(
    
    name: r'bonusActions',
    required: true,
    includeIfNull: false,
  )


  final List<PointsBonusActionResponseDto> bonusActions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PointsResponseDto &&
      other.balancePoints == balancePoints &&
      other.balanceValueHalalas == balanceValueHalalas &&
      other.expiringPoints == expiringPoints &&
      other.expiringAt == expiringAt &&
      other.tier == tier &&
      other.pointsPerRiyal == pointsPerRiyal &&
      other.halalasPerPoint == halalasPerPoint &&
      other.minimumRedeemPoints == minimumRedeemPoints &&
      other.maxRedeemPercent == maxRedeemPercent &&
      other.bonusActions == bonusActions;

    @override
    int get hashCode =>
        balancePoints.hashCode +
        balanceValueHalalas.hashCode +
        expiringPoints.hashCode +
        (expiringAt == null ? 0 : expiringAt.hashCode) +
        tier.hashCode +
        pointsPerRiyal.hashCode +
        halalasPerPoint.hashCode +
        minimumRedeemPoints.hashCode +
        maxRedeemPercent.hashCode +
        bonusActions.hashCode;

  factory PointsResponseDto.fromJson(Map<String, dynamic> json) => _$PointsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PointsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

