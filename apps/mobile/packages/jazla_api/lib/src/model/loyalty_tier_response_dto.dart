//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/loyalty_tier.dart';
import 'package:json_annotation/json_annotation.dart';

part 'loyalty_tier_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LoyaltyTierResponseDto {
  /// Returns a new [LoyaltyTierResponseDto] instance.
  LoyaltyTierResponseDto({

    required  this.current,

    required  this.nextTier,

    required  this.pointsToNext,
  });

      /// The tier now: `silver` from 0, `gold` and `platinum` from the admin’s thresholds, on points earned in the last 12 months (expired ones count, points taken back with a returned order do not).
  @JsonKey(
    
    name: r'current',
    required: true,
    includeIfNull: false,
  unknownEnumValue: LoyaltyTier.unknownDefaultOpenApi,
  )


  final LoyaltyTier current;



      /// The tier above; null at `platinum`.
  @JsonKey(
    
    name: r'nextTier',
    required: true,
    includeIfNull: true,
  unknownEnumValue: LoyaltyTier.unknownDefaultOpenApi,
  )


  final LoyaltyTier? nextTier;



      /// Points still to earn for `nextTier`, within the 12 months; null at `platinum`.
  @JsonKey(
    
    name: r'pointsToNext',
    required: true,
    includeIfNull: true,
  )


  final int? pointsToNext;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LoyaltyTierResponseDto &&
      other.current == current &&
      other.nextTier == nextTier &&
      other.pointsToNext == pointsToNext;

    @override
    int get hashCode =>
        current.hashCode +
        (nextTier == null ? 0 : nextTier.hashCode) +
        (pointsToNext == null ? 0 : pointsToNext.hashCode);

  factory LoyaltyTierResponseDto.fromJson(Map<String, dynamic> json) => _$LoyaltyTierResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LoyaltyTierResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

