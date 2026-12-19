//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_moderation.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_story_settings_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateStorySettingsDto {
  /// Returns a new [UpdateStorySettingsDto] instance.
  UpdateStorySettingsDto({

    required  this.moderation,

    required  this.visibilityHours,
  });

      /// `pre` (review before showing) or `post` (show at once).
  @JsonKey(
    
    name: r'moderation',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StoryModeration.unknownDefaultOpenApi,
  )


  final StoryModeration moderation;



      /// Hours a story shows once published, 1 to 168. Stories already published keep their expiry.
          // minimum: 1
          // maximum: 168
  @JsonKey(
    
    name: r'visibilityHours',
    required: true,
    includeIfNull: false,
  )


  final int visibilityHours;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateStorySettingsDto &&
      other.moderation == moderation &&
      other.visibilityHours == visibilityHours;

    @override
    int get hashCode =>
        moderation.hashCode +
        visibilityHours.hashCode;

  factory UpdateStorySettingsDto.fromJson(Map<String, dynamic> json) => _$UpdateStorySettingsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateStorySettingsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

