// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_offer_story_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateOfferStoryDto _$CreateOfferStoryDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateOfferStoryDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['mediaId']);
      final val = CreateOfferStoryDto(
        mediaId: $checkedConvert('mediaId', (v) => v as String),
        caption: $checkedConvert('caption', (v) => v as String?),
        link: $checkedConvert(
          'link',
          (v) => v == null
              ? null
              : StoryLinkDto.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CreateOfferStoryDtoToJson(
  CreateOfferStoryDto instance,
) => <String, dynamic>{
  'mediaId': instance.mediaId,
  'caption': ?instance.caption,
  'link': ?instance.link?.toJson(),
};
