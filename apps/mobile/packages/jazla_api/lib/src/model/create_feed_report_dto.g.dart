// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_feed_report_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateFeedReportDto _$CreateFeedReportDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateFeedReportDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const ['targetType', 'targetId', 'reason'],
      );
      final val = CreateFeedReportDto(
        targetType: $checkedConvert(
          'targetType',
          (v) => $enumDecode(
            _$FeedReportTargetTypeEnumMap,
            v,
            unknownValue: FeedReportTargetType.unknownDefaultOpenApi,
          ),
        ),
        targetId: $checkedConvert('targetId', (v) => v as String),
        reason: $checkedConvert(
          'reason',
          (v) => $enumDecode(
            _$FeedReportReasonEnumMap,
            v,
            unknownValue: FeedReportReason.unknownDefaultOpenApi,
          ),
        ),
        note: $checkedConvert('note', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$CreateFeedReportDtoToJson(
  CreateFeedReportDto instance,
) => <String, dynamic>{
  'targetType': _$FeedReportTargetTypeEnumMap[instance.targetType]!,
  'targetId': instance.targetId,
  'reason': _$FeedReportReasonEnumMap[instance.reason]!,
  'note': ?instance.note,
};

const _$FeedReportTargetTypeEnumMap = {
  FeedReportTargetType.listing: 'listing',
  FeedReportTargetType.buyRequest: 'buy_request',
  FeedReportTargetType.conversation: 'conversation',
  FeedReportTargetType.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$FeedReportReasonEnumMap = {
  FeedReportReason.offensiveContent: 'offensive_content',
  FeedReportReason.fraud: 'fraud',
  FeedReportReason.harassment: 'harassment',
  FeedReportReason.other: 'other',
  FeedReportReason.unknownDefaultOpenApi: 'unknown_default_open_api',
};
