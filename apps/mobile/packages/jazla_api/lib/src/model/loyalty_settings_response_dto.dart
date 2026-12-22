//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'loyalty_settings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LoyaltySettingsResponseDto {
  /// Returns a new [LoyaltySettingsResponseDto] instance.
  LoyaltySettingsResponseDto({

    required  this.pointsPerRiyal,

    required  this.halalasPerPoint,

    required  this.minimumRedeemPoints,

    required  this.maxRedeemPercent,

    required  this.expiryDays,

    required  this.storyPublishedPoints,

    required  this.ratingPoints,

    required  this.referralPoints,

    required  this.charityContributionPoints,
  });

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



      /// The most of an order’s total that points may pay, in percent.
  @JsonKey(
    
    name: r'maxRedeemPercent',
    required: true,
    includeIfNull: false,
  )


  final int maxRedeemPercent;



      /// How many days points live after they are added.
  @JsonKey(
    
    name: r'expiryDays',
    required: true,
    includeIfNull: false,
  )


  final int expiryDays;



      /// Bonus points for a published pickup story; 0 turns it off.
  @JsonKey(
    
    name: r'storyPublishedPoints',
    required: true,
    includeIfNull: false,
  )


  final int storyPublishedPoints;



      /// Bonus points for rating a delivered order; 0 turns it off.
  @JsonKey(
    
    name: r'ratingPoints',
    required: true,
    includeIfNull: false,
  )


  final int ratingPoints;



      /// Bonus points to the inviter when a referred friend’s first order is delivered; 0 turns it off.
  @JsonKey(
    
    name: r'referralPoints',
    required: true,
    includeIfNull: false,
  )


  final int referralPoints;



      /// Bonus points for each paid Sahm Al-Khair contribution; 0 turns it off.
  @JsonKey(
    
    name: r'charityContributionPoints',
    required: true,
    includeIfNull: false,
  )


  final int charityContributionPoints;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LoyaltySettingsResponseDto &&
      other.pointsPerRiyal == pointsPerRiyal &&
      other.halalasPerPoint == halalasPerPoint &&
      other.minimumRedeemPoints == minimumRedeemPoints &&
      other.maxRedeemPercent == maxRedeemPercent &&
      other.expiryDays == expiryDays &&
      other.storyPublishedPoints == storyPublishedPoints &&
      other.ratingPoints == ratingPoints &&
      other.referralPoints == referralPoints &&
      other.charityContributionPoints == charityContributionPoints;

    @override
    int get hashCode =>
        pointsPerRiyal.hashCode +
        halalasPerPoint.hashCode +
        minimumRedeemPoints.hashCode +
        maxRedeemPercent.hashCode +
        expiryDays.hashCode +
        storyPublishedPoints.hashCode +
        ratingPoints.hashCode +
        referralPoints.hashCode +
        charityContributionPoints.hashCode;

  factory LoyaltySettingsResponseDto.fromJson(Map<String, dynamic> json) => _$LoyaltySettingsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LoyaltySettingsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

