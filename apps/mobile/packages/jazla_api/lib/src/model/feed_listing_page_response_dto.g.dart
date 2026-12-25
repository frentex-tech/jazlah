// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_listing_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedListingPageResponseDto _$FeedListingPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedListingPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor', 'totalCount']);
  final val = FeedListingPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => FeedListingResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
    totalCount: $checkedConvert('totalCount', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$FeedListingPageResponseDtoToJson(
  FeedListingPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
  'totalCount': instance.totalCount,
};
