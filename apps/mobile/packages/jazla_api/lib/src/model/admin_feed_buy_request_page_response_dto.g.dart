// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_buy_request_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedBuyRequestPageResponseDto _$AdminFeedBuyRequestPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedBuyRequestPageResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = AdminFeedBuyRequestPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AdminFeedBuyRequestResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedBuyRequestPageResponseDtoToJson(
  AdminFeedBuyRequestPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
