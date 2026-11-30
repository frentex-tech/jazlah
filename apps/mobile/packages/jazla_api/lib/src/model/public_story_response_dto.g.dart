// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_story_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicStoryResponseDto _$PublicStoryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicStoryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'mediaKind',
      'mediaUrl',
      'authorName',
      'caption',
      'vendor',
      'createdAt',
    ],
  );
  final val = PublicStoryResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    mediaKind: $checkedConvert(
      'mediaKind',
      (v) => $enumDecode(
        _$PublicStoryResponseDtoMediaKindEnumEnumMap,
        v,
        unknownValue: PublicStoryResponseDtoMediaKindEnum.unknownDefaultOpenApi,
      ),
    ),
    mediaUrl: $checkedConvert('mediaUrl', (v) => v as String?),
    authorName: $checkedConvert('authorName', (v) => v as String),
    caption: $checkedConvert('caption', (v) => v as String?),
    vendor: $checkedConvert(
      'vendor',
      (v) => v == null
          ? null
          : StoryVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$PublicStoryResponseDtoToJson(
  PublicStoryResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'mediaKind':
      _$PublicStoryResponseDtoMediaKindEnumEnumMap[instance.mediaKind]!,
  'mediaUrl': instance.mediaUrl,
  'authorName': instance.authorName,
  'caption': instance.caption,
  'vendor': instance.vendor?.toJson(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$PublicStoryResponseDtoMediaKindEnumEnumMap = {
  PublicStoryResponseDtoMediaKindEnum.photo: 'photo',
  PublicStoryResponseDtoMediaKindEnum.video: 'video',
  PublicStoryResponseDtoMediaKindEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
