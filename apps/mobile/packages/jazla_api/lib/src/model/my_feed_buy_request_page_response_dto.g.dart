// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_feed_buy_request_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MyFeedBuyRequestPageResponseDto _$MyFeedBuyRequestPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MyFeedBuyRequestPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = MyFeedBuyRequestPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                MyFeedBuyRequestResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$MyFeedBuyRequestPageResponseDtoToJson(
  MyFeedBuyRequestPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
