//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_vendor_response_dto.dart';
import 'package:jazla_api/src/model/story_author_type.dart';
import 'package:jazla_api/src/model/story_link_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_story_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicStoryResponseDto {
  /// Returns a new [PublicStoryResponseDto] instance.
  PublicStoryResponseDto({

    required  this.id,

    required  this.mediaKind,

    required  this.mediaUrl,

    required  this.durationMs,

    required  this.authorType,

    required  this.authorName,

    required  this.caption,

    required  this.link,

    required  this.vendor,

    required  this.createdAt,

    required  this.publishedAt,

    required  this.expiresAt,
  });

      /// The story’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// `photo` or `video` (MP4): how to show `mediaUrl`.
  @JsonKey(
    
    name: r'mediaKind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PublicStoryResponseDtoMediaKindEnum.unknownDefaultOpenApi,
  )


  final PublicStoryResponseDtoMediaKindEnum mediaKind;



      /// The photo or video, at a stable URL; null only if the file is gone (skip the story).
  @JsonKey(
    
    name: r'mediaUrl',
    required: true,
    includeIfNull: true,
  )


  final String? mediaUrl;



      /// A video’s length in milliseconds (at most 30,000); null for a photo.
  @JsonKey(
    
    name: r'durationMs',
    required: true,
    includeIfNull: true,
  )


  final int? durationMs;



      /// `customer` (about an order), `vendor` (a store’s offers) or `platform` (Jazlah).
  @JsonKey(
    
    name: r'authorType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryAuthorType.unknownDefaultOpenApi,
  )


  final StoryAuthorType authorType;



      /// Who posted it: the customer’s first name, or the store’s name (Jazlah’s for `platform`).
  @JsonKey(
    
    name: r'authorName',
    required: true,
    includeIfNull: false,
  )


  final String authorName;



      /// The caption; null for none.
  @JsonKey(
    
    name: r'caption',
    required: true,
    includeIfNull: true,
  )


  final String? caption;



      /// Where tapping the story leads; null for nowhere.
  @JsonKey(
    
    name: r'link',
    required: true,
    includeIfNull: true,
  )


  final StoryLinkResponseDto? link;



      /// The store: the order’s for a customer’s story, the poster’s for a vendor’s, Jazlah’s for `platform`. Null only if the store no longer exists.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: true,
  )


  final StoryVendorResponseDto? vendor;



      /// When it was posted (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it was published (UTC); null until approved.
  @JsonKey(
    
    name: r'publishedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? publishedAt;



      /// When it leaves the feed (UTC): published + the visibility hours. Null exactly when `publishedAt` is.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? expiresAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicStoryResponseDto &&
      other.id == id &&
      other.mediaKind == mediaKind &&
      other.mediaUrl == mediaUrl &&
      other.durationMs == durationMs &&
      other.authorType == authorType &&
      other.authorName == authorName &&
      other.caption == caption &&
      other.link == link &&
      other.vendor == vendor &&
      other.createdAt == createdAt &&
      other.publishedAt == publishedAt &&
      other.expiresAt == expiresAt;

    @override
    int get hashCode =>
        id.hashCode +
        mediaKind.hashCode +
        (mediaUrl == null ? 0 : mediaUrl.hashCode) +
        (durationMs == null ? 0 : durationMs.hashCode) +
        authorType.hashCode +
        authorName.hashCode +
        (caption == null ? 0 : caption.hashCode) +
        (link == null ? 0 : link.hashCode) +
        (vendor == null ? 0 : vendor.hashCode) +
        createdAt.hashCode +
        (publishedAt == null ? 0 : publishedAt.hashCode) +
        (expiresAt == null ? 0 : expiresAt.hashCode);

  factory PublicStoryResponseDto.fromJson(Map<String, dynamic> json) => _$PublicStoryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicStoryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `photo` or `video` (MP4): how to show `mediaUrl`.
enum PublicStoryResponseDtoMediaKindEnum {
    /// `photo` or `video` (MP4): how to show `mediaUrl`.
@JsonValue(r'photo')
photo(r'photo'),
    /// `photo` or `video` (MP4): how to show `mediaUrl`.
@JsonValue(r'video')
video(r'video'),
    /// `photo` or `video` (MP4): how to show `mediaUrl`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PublicStoryResponseDtoMediaKindEnum(this.value);

final String value;

@override
String toString() => value;
}


