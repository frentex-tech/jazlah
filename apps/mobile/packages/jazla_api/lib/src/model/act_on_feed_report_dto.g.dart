// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'act_on_feed_report_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ActOnFeedReportDto _$ActOnFeedReportDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ActOnFeedReportDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['action']);
      final val = ActOnFeedReportDto(
        action: $checkedConvert(
          'action',
          (v) => $enumDecode(
            _$FeedReportActionEnumMap,
            v,
            unknownValue: FeedReportAction.unknownDefaultOpenApi,
          ),
        ),
        reasonCode: $checkedConvert(
          'reasonCode',
          (v) => $enumDecodeNullable(
            _$ActOnFeedReportDtoReasonCodeEnumEnumMap,
            v,
            unknownValue:
                ActOnFeedReportDtoReasonCodeEnum.unknownDefaultOpenApi,
          ),
        ),
        note: $checkedConvert('note', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$ActOnFeedReportDtoToJson(
  ActOnFeedReportDto instance,
) => <String, dynamic>{
  'action': _$FeedReportActionEnumMap[instance.action]!,
  'reasonCode': ?_$ActOnFeedReportDtoReasonCodeEnumEnumMap[instance.reasonCode],
  'note': ?instance.note,
};

const _$FeedReportActionEnumMap = {
  FeedReportAction.removeContent: 'remove_content',
  FeedReportAction.warn: 'warn',
  FeedReportAction.ban: 'ban',
  FeedReportAction.close: 'close',
  FeedReportAction.dismiss: 'dismiss',
  FeedReportAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$ActOnFeedReportDtoReasonCodeEnumEnumMap = {
  ActOnFeedReportDtoReasonCodeEnum.prohibitedItem: 'prohibited_item',
  ActOnFeedReportDtoReasonCodeEnum.misleading: 'misleading',
  ActOnFeedReportDtoReasonCodeEnum.offensiveContent: 'offensive_content',
  ActOnFeedReportDtoReasonCodeEnum.fraud: 'fraud',
  ActOnFeedReportDtoReasonCodeEnum.duplicate: 'duplicate',
  ActOnFeedReportDtoReasonCodeEnum.other: 'other',
  ActOnFeedReportDtoReasonCodeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
