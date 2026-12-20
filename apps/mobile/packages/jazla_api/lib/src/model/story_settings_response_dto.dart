//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_moderation.dart';
import 'package:json_annotation/json_annotation.dart';

part 'story_settings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StorySettingsResponseDto {
  /// Returns a new [StorySettingsResponseDto] instance.
  StorySettingsResponseDto({

    required  this.moderation,

    required  this.visibilityHours,
  });

      /// `pre`: a new story waits for an admin before it shows (tell the author it is under review). `post`: it shows at once and an admin may hide it later. Jazlah’s own stories always show at once.
  @JsonKey(
    
    name: r'moderation',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryModeration.unknownDefaultOpenApi,
  )


  final StoryModeration moderation;



      /// How many hours a story shows once published.
          // minimum: 1
          // maximum: 168
  @JsonKey(
    
    name: r'visibilityHours',
    required: true,
    includeIfNull: false,
  )


  final int visibilityHours;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StorySettingsResponseDto &&
      other.moderation == moderation &&
      other.visibilityHours == visibilityHours;

    @override
    int get hashCode =>
        moderation.hashCode +
        visibilityHours.hashCode;

  factory StorySettingsResponseDto.fromJson(Map<String, dynamic> json) => _$StorySettingsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StorySettingsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

