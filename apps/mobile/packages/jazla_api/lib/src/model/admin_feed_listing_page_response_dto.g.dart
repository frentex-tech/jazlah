// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_listing_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedListingPageResponseDto _$AdminFeedListingPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedListingPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = AdminFeedListingPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                AdminFeedListingResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedListingPageResponseDtoToJson(
  AdminFeedListingPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
