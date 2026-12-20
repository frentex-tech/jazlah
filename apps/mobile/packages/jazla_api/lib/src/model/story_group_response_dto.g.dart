// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_group_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoryGroupResponseDto _$StoryGroupResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StoryGroupResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'key',
      'authorType',
      'authorName',
      'vendor',
      'stories',
    ],
  );
  final val = StoryGroupResponseDto(
    key: $checkedConvert('key', (v) => v as String),
    authorType: $checkedConvert(
      'authorType',
      (v) => $enumDecode(
        _$StoryAuthorTypeEnumMap,
        v,
        unknownValue: StoryAuthorType.unknownDefaultOpenApi,
      ),
    ),
    authorName: $checkedConvert('authorName', (v) => v as String),
    vendor: $checkedConvert(
      'vendor',
      (v) => v == null
          ? null
          : StoryVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    stories: $checkedConvert(
      'stories',
      (v) => (v as List<dynamic>)
          .map(
            (e) => PublicStoryResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$StoryGroupResponseDtoToJson(
  StoryGroupResponseDto instance,
) => <String, dynamic>{
  'key': instance.key,
  'authorType': _$StoryAuthorTypeEnumMap[instance.authorType]!,
  'authorName': instance.authorName,
  'vendor': instance.vendor?.toJson(),
  'stories': instance.stories.map((e) => e.toJson()).toList(),
};

const _$StoryAuthorTypeEnumMap = {
  StoryAuthorType.customer: 'customer',
  StoryAuthorType.vendor: 'vendor',
  StoryAuthorType.platform: 'platform',
  StoryAuthorType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
