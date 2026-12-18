//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/campaign_segment_response_dto.dart';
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

    required  this.status,

    required  this.scheduledAt,

    required  this.sentAt,

    required  this.recipients,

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



      /// Where it stands.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: CampaignResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final CampaignResponseDtoStatusEnum status;



      /// When it is (or was) sent (UTC).
  @JsonKey(
    
    name: r'scheduledAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime scheduledAt;



      /// When sending finished (UTC); null until then.
  @JsonKey(
    
    name: r'sentAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? sentAt;



      /// Customers it was sent to; null until sent.
  @JsonKey(
    
    name: r'recipients',
    required: true,
    includeIfNull: true,
  )


  final int? recipients;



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
      other.status == status &&
      other.scheduledAt == scheduledAt &&
      other.sentAt == sentAt &&
      other.recipients == recipients &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        titleAr.hashCode +
        titleEn.hashCode +
        bodyAr.hashCode +
        bodyEn.hashCode +
        segment.hashCode +
        status.hashCode +
        scheduledAt.hashCode +
        (sentAt == null ? 0 : sentAt.hashCode) +
        (recipients == null ? 0 : recipients.hashCode) +
        createdAt.hashCode;

  factory CampaignResponseDto.fromJson(Map<String, dynamic> json) => _$CampaignResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CampaignResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Where it stands.
enum CampaignResponseDtoStatusEnum {
    /// Where it stands.
@JsonValue(r'scheduled')
scheduled(r'scheduled'),
    /// Where it stands.
@JsonValue(r'sending')
sending(r'sending'),
    /// Where it stands.
@JsonValue(r'sent')
sent(r'sent'),
    /// Where it stands.
@JsonValue(r'cancelled')
cancelled(r'cancelled'),
    /// Where it stands.
@JsonValue(r'failed')
failed(r'failed'),
    /// Where it stands.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const CampaignResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


