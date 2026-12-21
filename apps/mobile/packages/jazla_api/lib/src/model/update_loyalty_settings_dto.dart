//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_loyalty_settings_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateLoyaltySettingsDto {
  /// Returns a new [UpdateLoyaltySettingsDto] instance.
  UpdateLoyaltySettingsDto({

    required  this.pointsPerRiyal,

    required  this.halalasPerPoint,

    required  this.minimumRedeemPoints,

    required  this.maxRedeemPercent,

    required  this.expiryDays,

    required  this.storyPublishedPoints,

    required  this.ratingPoints,

    required  this.referralPoints,

     this.charityContributionPoints,
  });

      /// Points per riyal, 0 to 100: an amount earns this × its halalas ÷ 100, rounded down once (57.60 SAR at 3 earns 172); 0 stops earning on orders.
          // minimum: 0
          // maximum: 100
  @JsonKey(
    
    name: r'pointsPerRiyal',
    required: true,
    includeIfNull: false,
  )


  final int pointsPerRiyal;



      /// Halalas one point is worth, 1 to 100.
          // minimum: 1
          // maximum: 100
  @JsonKey(
    
    name: r'halalasPerPoint',
    required: true,
    includeIfNull: false,
  )


  final int halalasPerPoint;



      /// The fewest points per redemption, 1 to 1000000.
          // minimum: 1
          // maximum: 1000000
  @JsonKey(
    
    name: r'minimumRedeemPoints',
    required: true,
    includeIfNull: false,
  )


  final int minimumRedeemPoints;



      /// The most of an order’s total points may pay, 1 to 100 percent.
          // minimum: 1
          // maximum: 100
  @JsonKey(
    
    name: r'maxRedeemPercent',
    required: true,
    includeIfNull: false,
  )


  final int maxRedeemPercent;



      /// Days points live, 30 to 3650. Points already added keep their date.
          // minimum: 30
          // maximum: 3650
  @JsonKey(
    
    name: r'expiryDays',
    required: true,
    includeIfNull: false,
  )


  final int expiryDays;



      /// Bonus for a published story, 0 to 100000.
          // minimum: 0
          // maximum: 100000
  @JsonKey(
    
    name: r'storyPublishedPoints',
    required: true,
    includeIfNull: false,
  )


  final int storyPublishedPoints;



      /// Bonus for a rating, 0 to 100000.
          // minimum: 0
          // maximum: 100000
  @JsonKey(
    
    name: r'ratingPoints',
    required: true,
    includeIfNull: false,
  )


  final int ratingPoints;



      /// Bonus for a referral, 0 to 100000.
          // minimum: 0
          // maximum: 100000
  @JsonKey(
    
    name: r'referralPoints',
    required: true,
    includeIfNull: false,
  )


  final int referralPoints;



      /// Bonus for a paid Sahm Al-Khair contribution, 0 to 100000. Left out: unchanged.
          // minimum: 0
          // maximum: 100000
  @JsonKey(
    
    name: r'charityContributionPoints',
    required: false,
    includeIfNull: false,
  )


  final int? charityContributionPoints;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateLoyaltySettingsDto &&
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

  factory UpdateLoyaltySettingsDto.fromJson(Map<String, dynamic> json) => _$UpdateLoyaltySettingsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateLoyaltySettingsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

