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

    required  this.city,

    required  this.lastOrderBefore,
  });

      /// The kind of segment.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CampaignSegmentResponseDtoKindEnum.unknownDefaultOpenApi,
  )


  final CampaignSegmentResponseDtoKindEnum kind;



      /// The city, with `city`; null otherwise.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final String? city;



      /// The day, with `last_order_before`; null otherwise.
  @JsonKey(
    
    name: r'lastOrderBefore',
    required: true,
    includeIfNull: true,
  )


  final DateTime? lastOrderBefore;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignSegmentResponseDto &&
      other.kind == kind &&
      other.city == city &&
      other.lastOrderBefore == lastOrderBefore;

    @override
    int get hashCode =>
        kind.hashCode +
        (city == null ? 0 : city.hashCode) +
        (lastOrderBefore == null ? 0 : lastOrderBefore.hashCode);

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
@JsonValue(r'city')
city(r'city'),
    /// The kind of segment.
@JsonValue(r'has_ordered')
hasOrdered(r'has_ordered'),
    /// The kind of segment.
@JsonValue(r'never_ordered')
neverOrdered(r'never_ordered'),
    /// The kind of segment.
@JsonValue(r'last_order_before')
lastOrderBefore(r'last_order_before'),
    /// The kind of segment.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignSegmentResponseDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


