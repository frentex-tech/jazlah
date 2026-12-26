// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'report_context_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReportContextDetailResponseDto _$ReportContextDetailResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReportContextDetailResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['type', 'id', 'title', 'status']);
  final val = ReportContextDetailResponseDto(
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
    status: $checkedConvert('status', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ReportContextDetailResponseDtoToJson(
  ReportContextDetailResponseDto instance,
) => <String, dynamic>{
  'type': _$FeedPostTypeEnumMap[instance.type]!,
  'id': instance.id,
  'title': instance.title,
  'status': instance.status,
};

const _$FeedPostTypeEnumMap = {
  FeedPostType.listing: 'feed_listing',
  FeedPostType.buyRequest: 'feed_buy_request',
  FeedPostType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
