// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_story_settings_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateStorySettingsDto _$UpdateStorySettingsDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateStorySettingsDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['moderation', 'visibilityHours']);
  final val = UpdateStorySettingsDto(
    moderation: $checkedConvert(
      'moderation',
      (v) => $enumDecode(
        _$StoryModerationEnumMap,
        v,
        unknownValue: StoryModeration.unknownDefaultOpenApi,
      ),
    ),
    visibilityHours: $checkedConvert(
      'visibilityHours',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$UpdateStorySettingsDtoToJson(
  UpdateStorySettingsDto instance,
) => <String, dynamic>{
  'moderation': _$StoryModerationEnumMap[instance.moderation]!,
  'visibilityHours': instance.visibilityHours,
};

const _$StoryModerationEnumMap = {
  StoryModeration.pre: 'pre',
  StoryModeration.post: 'post',
  StoryModeration.unknownDefaultOpenApi: 'unknown_default_open_api',
};
