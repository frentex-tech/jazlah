// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_settings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StorySettingsResponseDto _$StorySettingsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StorySettingsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['moderation', 'visibilityHours']);
  final val = StorySettingsResponseDto(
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

Map<String, dynamic> _$StorySettingsResponseDtoToJson(
  StorySettingsResponseDto instance,
) => <String, dynamic>{
  'moderation': _$StoryModerationEnumMap[instance.moderation]!,
  'visibilityHours': instance.visibilityHours,
};

const _$StoryModerationEnumMap = {
  StoryModeration.pre: 'pre',
  StoryModeration.post: 'post',
  StoryModeration.unknownDefaultOpenApi: 'unknown_default_open_api',
};
