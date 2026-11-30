// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_story_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateStoryDto _$CreateStoryDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateStoryDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['orderId', 'mediaId']);
      final val = CreateStoryDto(
        orderId: $checkedConvert('orderId', (v) => v as String),
        mediaId: $checkedConvert('mediaId', (v) => v as String),
        caption: $checkedConvert('caption', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$CreateStoryDtoToJson(CreateStoryDto instance) =>
    <String, dynamic>{
      'orderId': instance.orderId,
      'mediaId': instance.mediaId,
      'caption': ?instance.caption,
    };
