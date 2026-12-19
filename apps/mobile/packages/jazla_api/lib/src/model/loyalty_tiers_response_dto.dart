//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'loyalty_tiers_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LoyaltyTiersResponseDto {
  /// Returns a new [LoyaltyTiersResponseDto] instance.
  LoyaltyTiersResponseDto({

    required  this.goldTierPoints,

    required  this.platinumTierPoints,
  });

      /// Points earned in the last 12 months that reach gold.
  @JsonKey(
    
    name: r'goldTierPoints',
    required: true,
    includeIfNull: false,
  )


  final int goldTierPoints;



      /// Points earned in the last 12 months that reach platinum; above `goldTierPoints`.
  @JsonKey(
    
    name: r'platinumTierPoints',
    required: true,
    includeIfNull: false,
  )


  final int platinumTierPoints;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LoyaltyTiersResponseDto &&
      other.goldTierPoints == goldTierPoints &&
      other.platinumTierPoints == platinumTierPoints;

    @override
    int get hashCode =>
        goldTierPoints.hashCode +
        platinumTierPoints.hashCode;

  factory LoyaltyTiersResponseDto.fromJson(Map<String, dynamic> json) => _$LoyaltyTiersResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LoyaltyTiersResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

