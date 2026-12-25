// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_listing_image_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedListingImageResponseDto _$FeedListingImageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedListingImageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['mediaId', 'url']);
  final val = FeedListingImageResponseDto(
    mediaId: $checkedConvert('mediaId', (v) => v as String),
    url: $checkedConvert('url', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$FeedListingImageResponseDtoToJson(
  FeedListingImageResponseDto instance,
) => <String, dynamic>{'mediaId': instance.mediaId, 'url': instance.url};
