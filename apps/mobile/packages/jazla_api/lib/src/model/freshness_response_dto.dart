//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/freshness_media_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'freshness_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FreshnessResponseDto {
  /// Returns a new [FreshnessResponseDto] instance.
  FreshnessResponseDto({

    required  this.orderId,

    required  this.slaughteredAt,

    required  this.mediaIds,

    required  this.media,

    required  this.vetName,

    required  this.vetStampMediaId,

    required  this.vetStampUrl,
  });

      /// Order this proof documents.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



      /// Recorded slaughter time (UTC).
  @JsonKey(
    
    name: r'slaughteredAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime slaughteredAt;



      /// Proof files in display order.
  @JsonKey(
    
    name: r'mediaIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> mediaIds;



      /// Private photo/video download links.
  @JsonKey(
    
    name: r'media',
    required: true,
    includeIfNull: false,
  )


  final List<FreshnessMediaResponseDto> media;



      /// Veterinarian name; null without one.
  @JsonKey(
    
    name: r'vetName',
    required: true,
    includeIfNull: true,
  )


  final String? vetName;



      /// Veterinarian stamp image; null without one.
  @JsonKey(
    
    name: r'vetStampMediaId',
    required: true,
    includeIfNull: true,
  )


  final String? vetStampMediaId;



      /// Short-lived private stamp download URL; null without one.
  @JsonKey(
    
    name: r'vetStampUrl',
    required: true,
    includeIfNull: true,
  )


  final String? vetStampUrl;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FreshnessResponseDto &&
      other.orderId == orderId &&
      other.slaughteredAt == slaughteredAt &&
      other.mediaIds == mediaIds &&
      other.media == media &&
      other.vetName == vetName &&
      other.vetStampMediaId == vetStampMediaId &&
      other.vetStampUrl == vetStampUrl;

    @override
    int get hashCode =>
        orderId.hashCode +
        slaughteredAt.hashCode +
        mediaIds.hashCode +
        media.hashCode +
        (vetName == null ? 0 : vetName.hashCode) +
        (vetStampMediaId == null ? 0 : vetStampMediaId.hashCode) +
        (vetStampUrl == null ? 0 : vetStampUrl.hashCode);

  factory FreshnessResponseDto.fromJson(Map<String, dynamic> json) => _$FreshnessResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FreshnessResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

