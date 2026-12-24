//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cms_link_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_banner_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateBannerDto {
  /// Returns a new [CreateBannerDto] instance.
  CreateBannerDto({

    required  this.imageArId,

    required  this.imageEnId,

     this.phoneImageArId,

     this.phoneImageEnId,

     this.link,

     this.startsAt,

     this.endsAt,

     this.sortOrder = 0,

     this.isActive = true,
  });

      /// The Arabic image: a confirmed `cms.image` upload (`POST /v1/admin/media/uploads`, upload, confirm).
  @JsonKey(
    
    name: r'imageArId',
    required: true,
    includeIfNull: false,
  )


  final String imageArId;



      /// The English image: a confirmed `cms.image` upload.
  @JsonKey(
    
    name: r'imageEnId',
    required: true,
    includeIfNull: false,
  )


  final String imageEnId;



      /// The Arabic image for phones, 1080×810 (4:3): a confirmed `cms.image` upload. Null or left out: phones show `imageArId`.
  @JsonKey(
    
    name: r'phoneImageArId',
    required: false,
    includeIfNull: false,
  )


  final String? phoneImageArId;



      /// The English image for phones, 1080×810 (4:3): a confirmed `cms.image` upload. Null or left out: phones show `imageEnId`.
  @JsonKey(
    
    name: r'phoneImageEnId',
    required: false,
    includeIfNull: false,
  )


  final String? phoneImageEnId;



      /// What it opens; left out or null: nothing.
  @JsonKey(
    
    name: r'link',
    required: false,
    includeIfNull: false,
  )


  final CmsLinkDto? link;



      /// When it starts showing (UTC; the dashboard enters Riyadh time). Null or left out: now.
  @JsonKey(
    
    name: r'startsAt',
    required: false,
    includeIfNull: false,
  )


  final DateTime? startsAt;



      /// When it stops showing (UTC), after `startsAt`. Null or left out: until switched off.
  @JsonKey(
    
    name: r'endsAt',
    required: false,
    includeIfNull: false,
  )


  final DateTime? endsAt;



      /// Position among the banners, lowest first.
          // minimum: 0
          // maximum: 1000
  @JsonKey(
    defaultValue: 0,
    name: r'sortOrder',
    required: false,
    includeIfNull: false,
  )


  final int? sortOrder;



      /// Switched on; off hides it whatever the dates.
  @JsonKey(
    defaultValue: true,
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )


  final bool? isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateBannerDto &&
      other.imageArId == imageArId &&
      other.imageEnId == imageEnId &&
      other.phoneImageArId == phoneImageArId &&
      other.phoneImageEnId == phoneImageEnId &&
      other.link == link &&
      other.startsAt == startsAt &&
      other.endsAt == endsAt &&
      other.sortOrder == sortOrder &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        imageArId.hashCode +
        imageEnId.hashCode +
        (phoneImageArId == null ? 0 : phoneImageArId.hashCode) +
        (phoneImageEnId == null ? 0 : phoneImageEnId.hashCode) +
        (link == null ? 0 : link.hashCode) +
        (startsAt == null ? 0 : startsAt.hashCode) +
        (endsAt == null ? 0 : endsAt.hashCode) +
        sortOrder.hashCode +
        isActive.hashCode;

  factory CreateBannerDto.fromJson(Map<String, dynamic> json) => _$CreateBannerDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateBannerDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

