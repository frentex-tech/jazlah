//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_loyalty_tiers_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateLoyaltyTiersDto {
  /// Returns a new [UpdateLoyaltyTiersDto] instance.
  UpdateLoyaltyTiersDto({

    required  this.goldTierPoints,

    required  this.platinumTierPoints,
  });

      /// Points earned in the last 12 months that reach gold, 1 to 10000000.
          // minimum: 1
          // maximum: 10000000
  @JsonKey(
    
    name: r'goldTierPoints',
    required: true,
    includeIfNull: false,
  )


  final int goldTierPoints;



      /// Points earned in the last 12 months that reach platinum, above gold (VALIDATION_FAILED `aboveGold` otherwise), up to 10000000.
          // minimum: 2
          // maximum: 10000000
  @JsonKey(
    
    name: r'platinumTierPoints',
    required: true,
    includeIfNull: false,
  )


  final int platinumTierPoints;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateLoyaltyTiersDto &&
      other.goldTierPoints == goldTierPoints &&
      other.platinumTierPoints == platinumTierPoints;

    @override
    int get hashCode =>
        goldTierPoints.hashCode +
        platinumTierPoints.hashCode;

  factory UpdateLoyaltyTiersDto.fromJson(Map<String, dynamic> json) => _$UpdateLoyaltyTiersDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateLoyaltyTiersDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

