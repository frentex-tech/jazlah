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
      'durationMs',
      'authorType',
      'authorName',
      'caption',
      'link',
      'vendor',
      'createdAt',
      'publishedAt',
      'expiresAt',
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
    durationMs: $checkedConvert('durationMs', (v) => (v as num?)?.toInt()),
    authorType: $checkedConvert(
      'authorType',
      (v) => $enumDecode(
        _$StoryAuthorTypeEnumMap,
        v,
        unknownValue: StoryAuthorType.unknownDefaultOpenApi,
      ),
    ),
    authorName: $checkedConvert('authorName', (v) => v as String),
    caption: $checkedConvert('caption', (v) => v as String?),
    link: $checkedConvert(
      'link',
      (v) => v == null
          ? null
          : StoryLinkResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    vendor: $checkedConvert(
      'vendor',
      (v) => v == null
          ? null
          : StoryVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    publishedAt: $checkedConvert(
      'publishedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    expiresAt: $checkedConvert(
      'expiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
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
  'durationMs': instance.durationMs,
  'authorType': _$StoryAuthorTypeEnumMap[instance.authorType]!,
  'authorName': instance.authorName,
  'caption': instance.caption,
  'link': instance.link?.toJson(),
  'vendor': instance.vendor?.toJson(),
  'createdAt': instance.createdAt.toIso8601String(),
  'publishedAt': instance.publishedAt?.toIso8601String(),
  'expiresAt': instance.expiresAt?.toIso8601String(),
};

const _$PublicStoryResponseDtoMediaKindEnumEnumMap = {
  PublicStoryResponseDtoMediaKindEnum.photo: 'photo',
  PublicStoryResponseDtoMediaKindEnum.video: 'video',
  PublicStoryResponseDtoMediaKindEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$StoryAuthorTypeEnumMap = {
  StoryAuthorType.customer: 'customer',
  StoryAuthorType.vendor: 'vendor',
  StoryAuthorType.platform: 'platform',
  StoryAuthorType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
