// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_context_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportContextResponseDto _$ReportContextResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReportContextResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['type', 'id', 'title']);
  final val = ReportContextResponseDto(
    type: $checkedConvert(
      'type',
      (v) => $enumDecode(
        _$FeedPostTypeEnumMap,
        v,
        unknownValue: FeedPostType.unknownDefaultOpenApi,
      ),
    ),
    id: $checkedConvert('id', (v) => v as String),
    title: $checkedConvert('title', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ReportContextResponseDtoToJson(
  ReportContextResponseDto instance,
) => <String, dynamic>{
  'type': _$FeedPostTypeEnumMap[instance.type]!,
  'id': instance.id,
  'title': instance.title,
};

const _$FeedPostTypeEnumMap = {
  FeedPostType.listing: 'feed_listing',
  FeedPostType.buyRequest: 'feed_buy_request',
  FeedPostType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
