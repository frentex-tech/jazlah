//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'campaign_audience_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CampaignAudienceResponseDto {
  /// Returns a new [CampaignAudienceResponseDto] instance.
  CampaignAudienceResponseDto({

    required  this.count,
  });

      /// Customers in the segment who accept marketing and have a device.
  @JsonKey(
    
    name: r'count',
    required: true,
    includeIfNull: false,
  )


  final int count;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignAudienceResponseDto &&
      other.count == count;

    @override
    int get hashCode =>
        count.hashCode;

  factory CampaignAudienceResponseDto.fromJson(Map<String, dynamic> json) => _$CampaignAudienceResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignAudienceResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

