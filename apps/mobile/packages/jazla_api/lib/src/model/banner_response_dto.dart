//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cms_link_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'banner_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BannerResponseDto {
  /// Returns a new [BannerResponseDto] instance.
  BannerResponseDto({

    required  this.id,

    required  this.imageArId,

    required  this.imageEnId,

    required  this.imageArUrl,

    required  this.imageEnUrl,

    required  this.link,

    required  this.startsAt,

    required  this.endsAt,

    required  this.sortOrder,

    required  this.isActive,

    required  this.isLive,

    required  this.createdAt,
  });

      /// The banner’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The Arabic image upload.
  @JsonKey(
    
    name: r'imageArId',
    required: true,
    includeIfNull: false,
  )


  final String imageArId;



      /// The English image upload.
  @JsonKey(
    
    name: r'imageEnId',
    required: true,
    includeIfNull: false,
  )


  final String imageEnId;



      /// The Arabic image’s public URL; null if the file is gone.
  @JsonKey(
    
    name: r'imageArUrl',
    required: true,
    includeIfNull: true,
  )


  final String? imageArUrl;



      /// The English image’s public URL; null if the file is gone.
  @JsonKey(
    
    name: r'imageEnUrl',
    required: true,
    includeIfNull: true,
  )


  final String? imageEnUrl;



      /// What it opens; null: nothing.
  @JsonKey(
    
    name: r'link',
    required: true,
    includeIfNull: true,
  )


  final CmsLinkResponseDto? link;



      /// When it starts showing; null: at once.
  @JsonKey(
    
    name: r'startsAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? startsAt;



      /// When it stops showing; null: never.
  @JsonKey(
    
    name: r'endsAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? endsAt;



      /// Position, lowest first.
  @JsonKey(
    
    name: r'sortOrder',
    required: true,
    includeIfNull: false,
  )


  final int sortOrder;



      /// Switched on.
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;



      /// Showing in the app now: switched on and within its dates.
  @JsonKey(
    
    name: r'isLive',
    required: true,
    includeIfNull: false,
  )


  final bool isLive;



      /// When it was created.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is BannerResponseDto &&
      other.id == id &&
      other.imageArId == imageArId &&
      other.imageEnId == imageEnId &&
      other.imageArUrl == imageArUrl &&
      other.imageEnUrl == imageEnUrl &&
      other.link == link &&
      other.startsAt == startsAt &&
      other.endsAt == endsAt &&
      other.sortOrder == sortOrder &&
      other.isActive == isActive &&
      other.isLive == isLive &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        imageArId.hashCode +
        imageEnId.hashCode +
        (imageArUrl == null ? 0 : imageArUrl.hashCode) +
        (imageEnUrl == null ? 0 : imageEnUrl.hashCode) +
        (link == null ? 0 : link.hashCode) +
        (startsAt == null ? 0 : startsAt.hashCode) +
        (endsAt == null ? 0 : endsAt.hashCode) +
        sortOrder.hashCode +
        isActive.hashCode +
        isLive.hashCode +
        createdAt.hashCode;

  factory BannerResponseDto.fromJson(Map<String, dynamic> json) => _$BannerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$BannerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

