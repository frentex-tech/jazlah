//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_link_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_offer_story_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateOfferStoryDto {
  /// Returns a new [CreateOfferStoryDto] instance.
  CreateOfferStoryDto({

    required  this.mediaId,

     this.caption,

     this.link,
  });

      /// The confirmed `stories.media` upload of this user (a photo, or a video of at most 30 seconds): `POST /v1/{vendor|admin}/media/uploads`, upload, then confirm. MEDIA_NOT_FOUND for another file, MEDIA_NOT_READY before it is confirmed.
  @JsonKey(
    
    name: r'mediaId',
    required: true,
    includeIfNull: false,
  )


  final String mediaId;



      /// 1 to 300 characters; trimmed, and blank or left out is no caption.
  @JsonKey(
    
    name: r'caption',
    required: false,
    includeIfNull: false,
  )


  final String? caption;



      /// Where the story leads; left out or null for nowhere.
  @JsonKey(
    
    name: r'link',
    required: false,
    includeIfNull: false,
  )


  final StoryLinkDto? link;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateOfferStoryDto &&
      other.mediaId == mediaId &&
      other.caption == caption &&
      other.link == link;

    @override
    int get hashCode =>
        mediaId.hashCode +
        (caption == null ? 0 : caption.hashCode) +
        (link == null ? 0 : link.hashCode);

  factory CreateOfferStoryDto.fromJson(Map<String, dynamic> json) => _$CreateOfferStoryDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateOfferStoryDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

