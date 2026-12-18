//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'campaign_segment_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CampaignSegmentDto {
  /// Returns a new [CampaignSegmentDto] instance.
  CampaignSegmentDto({

    required  this.kind,

     this.days,

     this.tier,

     this.city,
  });

      /// `all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CampaignSegmentDtoKindEnum.unknownDefaultOpenApi,
  )


  final CampaignSegmentDtoKindEnum kind;



      /// With `ordered_within_days` (required then): customers with an order in the last 1 to 365 days.
          // minimum: 1
          // maximum: 365
  @JsonKey(
    
    name: r'days',
    required: false,
    includeIfNull: false,
  )


  final int? days;



      /// With `loyalty_tier` (required then): the tier now.
  @JsonKey(
    
    name: r'tier',
    required: false,
    includeIfNull: false,
  unknownEnumValue: CampaignSegmentDtoTierEnum.unknownDefaultOpenApi,
  )


  final CampaignSegmentDtoTierEnum? tier;



      /// With `city` (required then): the city of a saved address, 2 to 60 characters; trimmed, compared without case.
  @JsonKey(
    
    name: r'city',
    required: false,
    includeIfNull: false,
  )


  final String? city;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignSegmentDto &&
      other.kind == kind &&
      other.days == days &&
      other.tier == tier &&
      other.city == city;

    @override
    int get hashCode =>
        kind.hashCode +
        days.hashCode +
        tier.hashCode +
        city.hashCode;

  factory CampaignSegmentDto.fromJson(Map<String, dynamic> json) => _$CampaignSegmentDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignSegmentDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).
enum CampaignSegmentDtoKindEnum {
    /// `all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).
@JsonValue(r'all')
all(r'all'),
    /// `all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).
@JsonValue(r'ordered_within_days')
orderedWithinDays(r'ordered_within_days'),
    /// `all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).
@JsonValue(r'never_ordered')
neverOrdered(r'never_ordered'),
    /// `all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).
@JsonValue(r'loyalty_tier')
loyaltyTier(r'loyalty_tier'),
    /// `all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).
@JsonValue(r'city')
city(r'city'),
    /// `all`, `ordered_within_days` (with `days`), `never_ordered`, `loyalty_tier` (with `tier`) or `city` (with `city`).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignSegmentDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


/// With `loyalty_tier` (required then): the tier now.
enum CampaignSegmentDtoTierEnum {
    /// With `loyalty_tier` (required then): the tier now.
@JsonValue(r'silver')
silver(r'silver'),
    /// With `loyalty_tier` (required then): the tier now.
@JsonValue(r'gold')
gold(r'gold'),
    /// With `loyalty_tier` (required then): the tier now.
@JsonValue(r'platinum')
platinum(r'platinum'),
    /// With `loyalty_tier` (required then): the tier now.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignSegmentDtoTierEnum(this.value);

final String value;

@override
String toString() => value;
}


