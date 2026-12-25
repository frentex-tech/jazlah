// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_feed_listing_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MyFeedListingPageResponseDto _$MyFeedListingPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MyFeedListingPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = MyFeedListingPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => MyFeedListingResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$MyFeedListingPageResponseDtoToJson(
  MyFeedListingPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
