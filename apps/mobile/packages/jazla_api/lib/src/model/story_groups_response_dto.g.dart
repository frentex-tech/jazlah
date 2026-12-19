// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_groups_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoryGroupsResponseDto _$StoryGroupsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StoryGroupsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = StoryGroupsResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => StoryGroupResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$StoryGroupsResponseDtoToJson(
  StoryGroupsResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
