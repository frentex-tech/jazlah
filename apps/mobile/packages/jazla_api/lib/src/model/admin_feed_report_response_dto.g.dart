// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_report_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedReportResponseDto _$AdminFeedReportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedReportResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'status',
      'targetType',
      'reason',
      'reporter',
      'reportedUser',
      'context',
      'createdAt',
    ],
  );
  final val = AdminFeedReportResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => (v as num).toInt()),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$FeedReportStatusEnumMap,
        v,
        unknownValue: FeedReportStatus.unknownDefaultOpenApi,
      ),
    ),
    targetType: $checkedConvert(
      'targetType',
      (v) => $enumDecode(
        _$FeedReportTargetTypeEnumMap,
        v,
        unknownValue: FeedReportTargetType.unknownDefaultOpenApi,
      ),
    ),
    reason: $checkedConvert(
      'reason',
      (v) => $enumDecode(
        _$FeedReportReasonEnumMap,
        v,
        unknownValue: FeedReportReason.unknownDefaultOpenApi,
      ),
    ),
    reporter: $checkedConvert(
      'reporter',
      (v) => ModerationUserResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    reportedUser: $checkedConvert(
      'reportedUser',
      (v) => ReportedUserResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    context: $checkedConvert(
      'context',
      (v) => ReportContextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedReportResponseDtoToJson(
  AdminFeedReportResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$FeedReportStatusEnumMap[instance.status]!,
  'targetType': _$FeedReportTargetTypeEnumMap[instance.targetType]!,
  'reason': _$FeedReportReasonEnumMap[instance.reason]!,
  'reporter': instance.reporter.toJson(),
  'reportedUser': instance.reportedUser.toJson(),
  'context': instance.context.toJson(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$FeedReportStatusEnumMap = {
  FeedReportStatus.open: 'open',
  FeedReportStatus.inReview: 'in_review',
  FeedReportStatus.actioned: 'actioned',
  FeedReportStatus.dismissed: 'dismissed',
  FeedReportStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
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
