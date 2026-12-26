// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_report_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedReportDetailResponseDto _$AdminFeedReportDetailResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedReportDetailResponseDto', json, (
  $checkedConvert,
) {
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
      'createdAt',
      'targetId',
      'note',
      'context',
      'previousReports',
      'actions',
      'allowedActions',
      'closedAt',
    ],
  );
  final val = AdminFeedReportDetailResponseDto(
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
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    targetId: $checkedConvert('targetId', (v) => v as String),
    note: $checkedConvert('note', (v) => v as String?),
    context: $checkedConvert(
      'context',
      (v) => ReportContextDetailResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    previousReports: $checkedConvert(
      'previousReports',
      (v) => (v as num).toInt(),
    ),
    actions: $checkedConvert(
      'actions',
      (v) => (v as List<dynamic>)
          .map(
            (e) => ReportActionEntryResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    allowedActions: $checkedConvert(
      'allowedActions',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$FeedReportActionEnumMap, e))
          .toList(),
    ),
    closedAt: $checkedConvert(
      'closedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedReportDetailResponseDtoToJson(
  AdminFeedReportDetailResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$FeedReportStatusEnumMap[instance.status]!,
  'targetType': _$FeedReportTargetTypeEnumMap[instance.targetType]!,
  'reason': _$FeedReportReasonEnumMap[instance.reason]!,
  'reporter': instance.reporter.toJson(),
  'reportedUser': instance.reportedUser.toJson(),
  'createdAt': instance.createdAt.toIso8601String(),
  'targetId': instance.targetId,
  'note': instance.note,
  'context': instance.context.toJson(),
  'previousReports': instance.previousReports,
  'actions': instance.actions.map((e) => e.toJson()).toList(),
  'allowedActions': instance.allowedActions
      .map((e) => _$FeedReportActionEnumMap[e]!)
      .toList(),
  'closedAt': instance.closedAt?.toIso8601String(),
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

const _$FeedReportActionEnumMap = {
  FeedReportAction.removeContent: 'remove_content',
  FeedReportAction.warn: 'warn',
  FeedReportAction.ban: 'ban',
  FeedReportAction.close: 'close',
  FeedReportAction.dismiss: 'dismiss',
  FeedReportAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
