// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoryPageResponseDto _$StoryPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StoryPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = StoryPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => StoryResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$StoryPageResponseDtoToJson(
  StoryPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
