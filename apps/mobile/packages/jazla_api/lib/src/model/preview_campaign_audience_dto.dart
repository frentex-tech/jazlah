//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/campaign_segment_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'preview_campaign_audience_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PreviewCampaignAudienceDto {
  /// Returns a new [PreviewCampaignAudienceDto] instance.
  PreviewCampaignAudienceDto({

    required  this.segment,
  });

      /// Who would get it.
  @JsonKey(
    
    name: r'segment',
    required: true,
    includeIfNull: false,
  )


  final CampaignSegmentDto segment;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PreviewCampaignAudienceDto &&
      other.segment == segment;

    @override
    int get hashCode =>
        segment.hashCode;

  factory PreviewCampaignAudienceDto.fromJson(Map<String, dynamic> json) => _$PreviewCampaignAudienceDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PreviewCampaignAudienceDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

