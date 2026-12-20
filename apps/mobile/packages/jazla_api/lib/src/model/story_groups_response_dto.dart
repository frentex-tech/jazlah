//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_group_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'story_groups_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoryGroupsResponseDto {
  /// Returns a new [StoryGroupsResponseDto] instance.
  StoryGroupsResponseDto({

    required  this.items,
  });

      /// Jazlah first, then the authors by their newest story, newest first. Only live stories (approved and not expired); vendors’ and Jazlah’s only while `features.vendorStories` is on.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<StoryGroupResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryGroupsResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory StoryGroupsResponseDto.fromJson(Map<String, dynamic> json) => _$StoryGroupsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryGroupsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

