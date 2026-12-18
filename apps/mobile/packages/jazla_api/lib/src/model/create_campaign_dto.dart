//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/campaign_segment_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_campaign_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateCampaignDto {
  /// Returns a new [CreateCampaignDto] instance.
  CreateCampaignDto({

    required  this.titleAr,

    required  this.titleEn,

    required  this.bodyAr,

    required  this.bodyEn,

    required  this.segment,

     this.scheduledAt,
  });

      /// The title in Arabic, 1 to 60 characters.
  @JsonKey(
    
    name: r'titleAr',
    required: true,
    includeIfNull: false,
  )


  final String titleAr;



      /// The title in English, 1 to 60 characters.
  @JsonKey(
    
    name: r'titleEn',
    required: true,
    includeIfNull: false,
  )


  final String titleEn;



      /// The text in Arabic, 1 to 200 characters.
  @JsonKey(
    
    name: r'bodyAr',
    required: true,
    includeIfNull: false,
  )


  final String bodyAr;



      /// The text in English, 1 to 200 characters.
  @JsonKey(
    
    name: r'bodyEn',
    required: true,
    includeIfNull: false,
  )


  final String bodyEn;



      /// Who gets it.
  @JsonKey(
    
    name: r'segment',
    required: true,
    includeIfNull: false,
  )


  final CampaignSegmentDto segment;



      /// When to send it (UTC), in the future; left out: now.
  @JsonKey(
    
    name: r'scheduledAt',
    required: false,
    includeIfNull: false,
  )


  final DateTime? scheduledAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateCampaignDto &&
      other.titleAr == titleAr &&
      other.titleEn == titleEn &&
      other.bodyAr == bodyAr &&
      other.bodyEn == bodyEn &&
      other.segment == segment &&
      other.scheduledAt == scheduledAt;

    @override
    int get hashCode =>
        titleAr.hashCode +
        titleEn.hashCode +
        bodyAr.hashCode +
        bodyEn.hashCode +
        segment.hashCode +
        scheduledAt.hashCode;

  factory CreateCampaignDto.fromJson(Map<String, dynamic> json) => _$CreateCampaignDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateCampaignDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

