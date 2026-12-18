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

     this.city,

     this.lastOrderBefore,
  });

      /// `all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CampaignSegmentDtoKindEnum.unknownDefaultOpenApi,
  )


  final CampaignSegmentDtoKindEnum kind;



      /// With `city`: the city of a saved address, 2 to 60 characters; trimmed.
  @JsonKey(
    
    name: r'city',
    required: false,
    includeIfNull: false,
  )


  final String? city;



      /// With `last_order_before`: customers whose last order was before this Riyadh day.
  @JsonKey(
    
    name: r'lastOrderBefore',
    required: false,
    includeIfNull: false,
  )


  final DateTime? lastOrderBefore;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignSegmentDto &&
      other.kind == kind &&
      other.city == city &&
      other.lastOrderBefore == lastOrderBefore;

    @override
    int get hashCode =>
        kind.hashCode +
        city.hashCode +
        lastOrderBefore.hashCode;

  factory CampaignSegmentDto.fromJson(Map<String, dynamic> json) => _$CampaignSegmentDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignSegmentDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).
enum CampaignSegmentDtoKindEnum {
    /// `all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).
@JsonValue(r'all')
all(r'all'),
    /// `all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).
@JsonValue(r'city')
city(r'city'),
    /// `all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).
@JsonValue(r'has_ordered')
hasOrdered(r'has_ordered'),
    /// `all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).
@JsonValue(r'never_ordered')
neverOrdered(r'never_ordered'),
    /// `all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).
@JsonValue(r'last_order_before')
lastOrderBefore(r'last_order_before'),
    /// `all`, `city` (with `city`), `has_ordered`, `never_ordered`, or `last_order_before` (with `lastOrderBefore`).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignSegmentDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


