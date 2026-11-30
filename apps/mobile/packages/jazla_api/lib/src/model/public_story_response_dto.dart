//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_vendor_response_dto.dart';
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

    required  this.authorName,

    required  this.caption,

    required  this.vendor,

    required  this.createdAt,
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



      /// The first name of the customer who posted it.
  @JsonKey(
    
    name: r'authorName',
    required: true,
    includeIfNull: false,
  )


  final String authorName;



      /// The customer’s caption; null for none.
  @JsonKey(
    
    name: r'caption',
    required: true,
    includeIfNull: true,
  )


  final String? caption;



      /// The store the order came from; null only if the store no longer exists.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: true,
  )


  final StoryVendorResponseDto? vendor;



      /// When the customer posted it (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicStoryResponseDto &&
      other.id == id &&
      other.mediaKind == mediaKind &&
      other.mediaUrl == mediaUrl &&
      other.authorName == authorName &&
      other.caption == caption &&
      other.vendor == vendor &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        mediaKind.hashCode +
        (mediaUrl == null ? 0 : mediaUrl.hashCode) +
        authorName.hashCode +
        (caption == null ? 0 : caption.hashCode) +
        (vendor == null ? 0 : vendor.hashCode) +
        createdAt.hashCode;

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


