//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cms_link_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_banner_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicBannerResponseDto {
  /// Returns a new [PublicBannerResponseDto] instance.
  PublicBannerResponseDto({

    required  this.id,

    required  this.imageArUrl,

    required  this.imageEnUrl,

    required  this.phoneImageArUrl,

    required  this.phoneImageEnUrl,

    required  this.link,
  });

      /// The banner’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The image for Arabic; stable public URL.
  @JsonKey(
    
    name: r'imageArUrl',
    required: true,
    includeIfNull: false,
  )


  final String imageArUrl;



      /// The image for English; stable public URL.
  @JsonKey(
    
    name: r'imageEnUrl',
    required: true,
    includeIfNull: false,
  )


  final String imageEnUrl;



      /// The Arabic phone image’s public URL (4:3); null: show `imageArUrl` on phones too.
  @JsonKey(
    
    name: r'phoneImageArUrl',
    required: true,
    includeIfNull: true,
  )


  final String? phoneImageArUrl;



      /// The English phone image’s public URL (4:3); null: show `imageEnUrl` on phones too.
  @JsonKey(
    
    name: r'phoneImageEnUrl',
    required: true,
    includeIfNull: true,
  )


  final String? phoneImageEnUrl;



      /// What a tap opens; null: nothing.
  @JsonKey(
    
    name: r'link',
    required: true,
    includeIfNull: true,
  )


  final CmsLinkResponseDto? link;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicBannerResponseDto &&
      other.id == id &&
      other.imageArUrl == imageArUrl &&
      other.imageEnUrl == imageEnUrl &&
      other.phoneImageArUrl == phoneImageArUrl &&
      other.phoneImageEnUrl == phoneImageEnUrl &&
      other.link == link;

    @override
    int get hashCode =>
        id.hashCode +
        imageArUrl.hashCode +
        imageEnUrl.hashCode +
        (phoneImageArUrl == null ? 0 : phoneImageArUrl.hashCode) +
        (phoneImageEnUrl == null ? 0 : phoneImageEnUrl.hashCode) +
        (link == null ? 0 : link.hashCode);

  factory PublicBannerResponseDto.fromJson(Map<String, dynamic> json) => _$PublicBannerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicBannerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

