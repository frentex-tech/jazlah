//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/notification_link_dto.dart';
import 'package:jazla_api/src/model/campaign_segment_response_dto.dart';
import 'package:jazla_api/src/model/campaign_stats_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'campaign_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CampaignResponseDto {
  /// Returns a new [CampaignResponseDto] instance.
  CampaignResponseDto({

    required  this.id,

    required  this.titleAr,

    required  this.titleEn,

    required  this.bodyAr,

    required  this.bodyEn,

    required  this.segment,

    required  this.link,

    required  this.status,

    required  this.scheduledAt,

    required  this.sentAt,

    required  this.stats,

    required  this.createdAt,
  });

      /// The campaign (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The title in Arabic.
  @JsonKey(
    
    name: r'titleAr',
    required: true,
    includeIfNull: false,
  )


  final String titleAr;



      /// The title in English.
  @JsonKey(
    
    name: r'titleEn',
    required: true,
    includeIfNull: false,
  )


  final String titleEn;



      /// The text in Arabic.
  @JsonKey(
    
    name: r'bodyAr',
    required: true,
    includeIfNull: false,
  )


  final String bodyAr;



      /// The text in English.
  @JsonKey(
    
    name: r'bodyEn',
    required: true,
    includeIfNull: false,
  )


  final String bodyEn;



      /// Who it goes to.
  @JsonKey(
    
    name: r'segment',
    required: true,
    includeIfNull: false,
  )


  final CampaignSegmentResponseDto segment;



      /// What it opens; null: the inbox only.
  @JsonKey(
    
    name: r'link',
    required: true,
    includeIfNull: true,
  )


  final NotificationLinkDto? link;



      /// `draft` (editable), `scheduled`, `sending`, `sent` or `cancelled`.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CampaignResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final CampaignResponseDtoStatusEnum status;



      /// When sending starts (UTC); null while a draft.
  @JsonKey(
    
    name: r'scheduledAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? scheduledAt;



      /// When every recipient was processed (UTC); null until then.
  @JsonKey(
    
    name: r'sentAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? sentAt;



      /// Its reach so far.
  @JsonKey(
    
    name: r'stats',
    required: true,
    includeIfNull: false,
  )


  final CampaignStatsResponseDto stats;



      /// When it was made (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CampaignResponseDto &&
      other.id == id &&
      other.titleAr == titleAr &&
      other.titleEn == titleEn &&
      other.bodyAr == bodyAr &&
      other.bodyEn == bodyEn &&
      other.segment == segment &&
      other.link == link &&
      other.status == status &&
      other.scheduledAt == scheduledAt &&
      other.sentAt == sentAt &&
      other.stats == stats &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        titleAr.hashCode +
        titleEn.hashCode +
        bodyAr.hashCode +
        bodyEn.hashCode +
        segment.hashCode +
        (link == null ? 0 : link.hashCode) +
        status.hashCode +
        (scheduledAt == null ? 0 : scheduledAt.hashCode) +
        (sentAt == null ? 0 : sentAt.hashCode) +
        stats.hashCode +
        createdAt.hashCode;

  factory CampaignResponseDto.fromJson(Map<String, dynamic> json) => _$CampaignResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `draft` (editable), `scheduled`, `sending`, `sent` or `cancelled`.
enum CampaignResponseDtoStatusEnum {
    /// `draft` (editable), `scheduled`, `sending`, `sent` or `cancelled`.
@JsonValue(r'draft')
draft(r'draft'),
    /// `draft` (editable), `scheduled`, `sending`, `sent` or `cancelled`.
@JsonValue(r'scheduled')
scheduled(r'scheduled'),
    /// `draft` (editable), `scheduled`, `sending`, `sent` or `cancelled`.
@JsonValue(r'sending')
sending(r'sending'),
    /// `draft` (editable), `scheduled`, `sending`, `sent` or `cancelled`.
@JsonValue(r'sent')
sent(r'sent'),
    /// `draft` (editable), `scheduled`, `sending`, `sent` or `cancelled`.
@JsonValue(r'cancelled')
cancelled(r'cancelled'),
    /// `draft` (editable), `scheduled`, `sending`, `sent` or `cancelled`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


