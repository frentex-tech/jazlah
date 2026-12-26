// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_report_tab_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedReportTabCountsResponseDto _$FeedReportTabCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedReportTabCountsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['open', 'in_review', 'closed']);
  final val = FeedReportTabCountsResponseDto(
    open: $checkedConvert('open', (v) => (v as num).toInt()),
    inReview: $checkedConvert('in_review', (v) => (v as num).toInt()),
    closed: $checkedConvert('closed', (v) => (v as num).toInt()),
  );
  return val;
}, fieldKeyMap: const {'inReview': 'in_review'});

Map<String, dynamic> _$FeedReportTabCountsResponseDtoToJson(
  FeedReportTabCountsResponseDto instance,
) => <String, dynamic>{
  'open': instance.open,
  'in_review': instance.inReview,
  'closed': instance.closed,
};
