//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_vendor_response_dto.dart';
import 'package:jazla_api/src/model/story_author_type.dart';
import 'package:jazla_api/src/model/public_story_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'story_group_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoryGroupResponseDto {
  /// Returns a new [StoryGroupResponseDto] instance.
  StoryGroupResponseDto({

    required  this.key,

    required  this.authorType,

    required  this.authorName,

    required  this.vendor,

    required  this.stories,
  });

      /// A stable key for the author, to remember what was seen: `vendor:<store id>`, `platform`, or `customer:<opaque>` (it never reveals who the customer is).
  @JsonKey(
    
    name: r'key',
    required: true,
    includeIfNull: false,
  )


  final String key;



      /// Who posted them.
  @JsonKey(
    
    name: r'authorType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryAuthorType.unknownDefaultOpenApi,
  )


  final StoryAuthorType authorType;



      /// The name under the circle: the newest story’s `authorName`.
  @JsonKey(
    
    name: r'authorName',
    required: true,
    includeIfNull: false,
  )


  final String authorName;



      /// The store (its logo is the circle) for `vendor` and `platform`; for `customer`, the newest story’s store. Null only if the store no longer exists.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: true,
  )


  final StoryVendorResponseDto? vendor;



      /// The author’s live stories, oldest first (the order they play in).
  @JsonKey(
    
    name: r'stories',
    required: true,
    includeIfNull: false,
  )


  final List<PublicStoryResponseDto> stories;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryGroupResponseDto &&
      other.key == key &&
      other.authorType == authorType &&
      other.authorName == authorName &&
      other.vendor == vendor &&
      other.stories == stories;

    @override
    int get hashCode =>
        key.hashCode +
        authorType.hashCode +
        authorName.hashCode +
        (vendor == null ? 0 : vendor.hashCode) +
        stories.hashCode;

  factory StoryGroupResponseDto.fromJson(Map<String, dynamic> json) => _$StoryGroupResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryGroupResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

