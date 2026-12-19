//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'campaign_segment_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CampaignSegmentResponseDto {
  /// Returns a new [CampaignSegmentResponseDto] instance.
  CampaignSegmentResponseDto({

    required  this.kind,

    required  this.days,

    required  this.tier,

    required  this.city,
  });

      /// The kind of segment.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CampaignSegmentResponseDtoKindEnum.unknownDefaultOpenApi,
  )


  final CampaignSegmentResponseDtoKindEnum kind;



      /// The days, with `ordered_within_days`; null otherwise.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: true,
  )


  final int? days;



      /// The tier, with `loyalty_tier`; null otherwise.
  @JsonKey(
    
    name: r'tier',
    required: true,
    includeIfNull: true,
  unknownEnumValue: CampaignSegmentResponseDtoTierEnum.unknownDefaultOpenApi,
  )


  final CampaignSegmentResponseDtoTierEnum? tier;



      /// The city, with `city`; null otherwise.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final String? city;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignSegmentResponseDto &&
      other.kind == kind &&
      other.days == days &&
      other.tier == tier &&
      other.city == city;

    @override
    int get hashCode =>
        kind.hashCode +
        (days == null ? 0 : days.hashCode) +
        (tier == null ? 0 : tier.hashCode) +
        (city == null ? 0 : city.hashCode);

  factory CampaignSegmentResponseDto.fromJson(Map<String, dynamic> json) => _$CampaignSegmentResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignSegmentResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The kind of segment.
enum CampaignSegmentResponseDtoKindEnum {
    /// The kind of segment.
@JsonValue(r'all')
all(r'all'),
    /// The kind of segment.
@JsonValue(r'ordered_within_days')
orderedWithinDays(r'ordered_within_days'),
    /// The kind of segment.
@JsonValue(r'never_ordered')
neverOrdered(r'never_ordered'),
    /// The kind of segment.
@JsonValue(r'loyalty_tier')
loyaltyTier(r'loyalty_tier'),
    /// The kind of segment.
@JsonValue(r'city')
city(r'city'),
    /// The kind of segment.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignSegmentResponseDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


/// The tier, with `loyalty_tier`; null otherwise.
enum CampaignSegmentResponseDtoTierEnum {
    /// The tier, with `loyalty_tier`; null otherwise.
@JsonValue(r'silver')
silver(r'silver'),
    /// The tier, with `loyalty_tier`; null otherwise.
@JsonValue(r'gold')
gold(r'gold'),
    /// The tier, with `loyalty_tier`; null otherwise.
@JsonValue(r'platinum')
platinum(r'platinum'),
    /// The tier, with `loyalty_tier`; null otherwise.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignSegmentResponseDtoTierEnum(this.value);

final String value;

@override
String toString() => value;
}


