//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_listing_image_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedListingImageResponseDto {
  /// Returns a new [FeedListingImageResponseDto] instance.
  FeedListingImageResponseDto({

    required  this.mediaId,

    required  this.url,
  });

      /// The upload (UUID), as `imageMediaIds` names it.
  @JsonKey(
    
    name: r'mediaId',
    required: true,
    includeIfNull: false,
  )


  final String mediaId;



      /// Its stable public URL.
  @JsonKey(
    
    name: r'url',
    required: true,
    includeIfNull: false,
  )


  final String url;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedListingImageResponseDto &&
      other.mediaId == mediaId &&
      other.url == url;

    @override
    int get hashCode =>
        mediaId.hashCode +
        url.hashCode;

  factory FeedListingImageResponseDto.fromJson(Map<String, dynamic> json) => _$FeedListingImageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedListingImageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

