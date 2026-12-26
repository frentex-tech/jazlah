// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_buy_request_board_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedBuyRequestBoardResponseDto _$FeedBuyRequestBoardResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedBuyRequestBoardResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor', 'totalCount']);
  final val = FeedBuyRequestBoardResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                FeedBuyRequestResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
    totalCount: $checkedConvert('totalCount', (v) => v as num),
  );
  return val;
});

Map<String, dynamic> _$FeedBuyRequestBoardResponseDtoToJson(
  FeedBuyRequestBoardResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
  'totalCount': instance.totalCount,
};
