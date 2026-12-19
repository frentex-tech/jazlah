//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/campaign_link_dto.dart';
import 'package:jazla_api/src/model/campaign_segment_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_campaign_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateCampaignDto {
  /// Returns a new [UpdateCampaignDto] instance.
  UpdateCampaignDto({

     this.titleAr,

     this.titleEn,

     this.bodyAr,

     this.bodyEn,

     this.segment,

     this.link,
  });

      /// The title in Arabic, 1 to 60 characters.
  @JsonKey(
    
    name: r'titleAr',
    required: false,
    includeIfNull: false,
  )


  final String? titleAr;



      /// The title in English, 1 to 60 characters.
  @JsonKey(
    
    name: r'titleEn',
    required: false,
    includeIfNull: false,
  )


  final String? titleEn;



      /// The text in Arabic, 1 to 200 characters.
  @JsonKey(
    
    name: r'bodyAr',
    required: false,
    includeIfNull: false,
  )


  final String? bodyAr;



      /// The text in English, 1 to 200 characters.
  @JsonKey(
    
    name: r'bodyEn',
    required: false,
    includeIfNull: false,
  )


  final String? bodyEn;



      /// Who gets it.
  @JsonKey(
    
    name: r'segment',
    required: false,
    includeIfNull: false,
  )


  final CampaignSegmentDto? segment;



      /// What it opens; left out or null: the inbox only.
  @JsonKey(
    
    name: r'link',
    required: false,
    includeIfNull: false,
  )


  final CampaignLinkDto? link;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateCampaignDto &&
      other.titleAr == titleAr &&
      other.titleEn == titleEn &&
      other.bodyAr == bodyAr &&
      other.bodyEn == bodyEn &&
      other.segment == segment &&
      other.link == link;

    @override
    int get hashCode =>
        titleAr.hashCode +
        titleEn.hashCode +
        bodyAr.hashCode +
        bodyEn.hashCode +
        segment.hashCode +
        (link == null ? 0 : link.hashCode);

  factory UpdateCampaignDto.fromJson(Map<String, dynamic> json) => _$UpdateCampaignDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateCampaignDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

