// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customer_report_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CustomerReportResponseDto _$CustomerReportResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CustomerReportResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'targetType',
      'targetId',
      'reason',
      'status',
      'createdAt',
    ],
  );
  final val = CustomerReportResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => (v as num).toInt()),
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
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$FeedReportStatusEnumMap,
        v,
        unknownValue: FeedReportStatus.unknownDefaultOpenApi,
      ),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$CustomerReportResponseDtoToJson(
  CustomerReportResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'targetType': _$FeedReportTargetTypeEnumMap[instance.targetType]!,
  'targetId': instance.targetId,
  'reason': _$FeedReportReasonEnumMap[instance.reason]!,
  'status': _$FeedReportStatusEnumMap[instance.status]!,
  'createdAt': instance.createdAt.toIso8601String(),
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

const _$FeedReportStatusEnumMap = {
  FeedReportStatus.open: 'open',
  FeedReportStatus.inReview: 'in_review',
  FeedReportStatus.actioned: 'actioned',
  FeedReportStatus.dismissed: 'dismissed',
  FeedReportStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
