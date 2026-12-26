// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_ban_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedBanPageResponseDto _$FeedBanPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedBanPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = FeedBanPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => FeedBanResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$FeedBanPageResponseDtoToJson(
  FeedBanPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
