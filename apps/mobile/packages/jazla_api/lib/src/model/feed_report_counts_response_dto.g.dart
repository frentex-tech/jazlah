// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_report_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedReportCountsResponseDto _$FeedReportCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedReportCountsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['conversation', 'listing', 'buy_request'],
  );
  final val = FeedReportCountsResponseDto(
    conversation: $checkedConvert(
      'conversation',
      (v) => FeedReportTabCountsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    listing: $checkedConvert(
      'listing',
      (v) => FeedReportTabCountsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    buyRequest: $checkedConvert(
      'buy_request',
      (v) => FeedReportTabCountsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
}, fieldKeyMap: const {'buyRequest': 'buy_request'});

Map<String, dynamic> _$FeedReportCountsResponseDtoToJson(
  FeedReportCountsResponseDto instance,
) => <String, dynamic>{
  'conversation': instance.conversation.toJson(),
  'listing': instance.listing.toJson(),
  'buy_request': instance.buyRequest.toJson(),
};
