// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_buy_request_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedBuyRequestDetailResponseDto
_$AdminFeedBuyRequestDetailResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedBuyRequestDetailResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'type',
      'quantity',
      'unit',
      'unitWeightKg',
      'budgetHalalasPerUnit',
      'city',
      'neededBy',
      'notes',
      'status',
      'expiresAt',
      'responsesCount',
      'owner',
      'openReports',
      'removedAt',
      'removedReasonCode',
      'removedNote',
      'createdAt',
      'removedBy',
      'reports',
      'allowedActions',
    ],
  );
  final val = AdminFeedBuyRequestDetailResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    type: $checkedConvert(
      'type',
      (v) => FeedTypeRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    quantity: $checkedConvert('quantity', (v) => v as num),
    unit: $checkedConvert(
      'unit',
      (v) => $enumDecode(
        _$AdminFeedBuyRequestDetailResponseDtoUnitEnumEnumMap,
        v,
        unknownValue:
            AdminFeedBuyRequestDetailResponseDtoUnitEnum.unknownDefaultOpenApi,
      ),
    ),
    unitWeightKg: $checkedConvert('unitWeightKg', (v) => v as num?),
    budgetHalalasPerUnit: $checkedConvert(
      'budgetHalalasPerUnit',
      (v) => (v as num?)?.toInt(),
    ),
    city: $checkedConvert('city', (v) => v as String),
    neededBy: $checkedConvert(
      'neededBy',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    notes: $checkedConvert('notes', (v) => v as String?),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdminFeedBuyRequestStatusEnumMap,
        v,
        unknownValue: AdminFeedBuyRequestStatus.unknownDefaultOpenApi,
      ),
    ),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    responsesCount: $checkedConvert(
      'responsesCount',
      (v) => (v as num).toInt(),
    ),
    owner: $checkedConvert(
      'owner',
      (v) => AdminFeedBuyRequestOwnerResponseDto.fromJson(
        v as Map<String, dynamic>,
      ),
    ),
    openReports: $checkedConvert('openReports', (v) => (v as num).toInt()),
    removedAt: $checkedConvert(
      'removedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    removedReasonCode: $checkedConvert(
      'removedReasonCode',
      (v) => $enumDecodeNullable(
        _$AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnumEnumMap,
        v,
        unknownValue: AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum
            .unknownDefaultOpenApi,
      ),
    ),
    removedNote: $checkedConvert('removedNote', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    removedBy: $checkedConvert(
      'removedBy',
      (v) => v == null
          ? null
          : ModerationUserResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    reports: $checkedConvert(
      'reports',
      (v) => (v as List<dynamic>)
          .map((e) => PostReportResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    allowedActions: $checkedConvert(
      'allowedActions',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$FeedPostActionEnumMap, e))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedBuyRequestDetailResponseDtoToJson(
  AdminFeedBuyRequestDetailResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type.toJson(),
  'quantity': instance.quantity,
  'unit': _$AdminFeedBuyRequestDetailResponseDtoUnitEnumEnumMap[instance.unit]!,
  'unitWeightKg': instance.unitWeightKg,
  'budgetHalalasPerUnit': instance.budgetHalalasPerUnit,
  'city': instance.city,
  'neededBy': instance.neededBy?.toIso8601String(),
  'notes': instance.notes,
  'status': _$AdminFeedBuyRequestStatusEnumMap[instance.status]!,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'responsesCount': instance.responsesCount,
  'owner': instance.owner.toJson(),
  'openReports': instance.openReports,
  'removedAt': instance.removedAt?.toIso8601String(),
  'removedReasonCode':
      _$AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnumEnumMap[instance
          .removedReasonCode],
  'removedNote': instance.removedNote,
  'createdAt': instance.createdAt.toIso8601String(),
  'removedBy': instance.removedBy?.toJson(),
  'reports': instance.reports.map((e) => e.toJson()).toList(),
  'allowedActions': instance.allowedActions
      .map((e) => _$FeedPostActionEnumMap[e]!)
      .toList(),
};

const _$AdminFeedBuyRequestDetailResponseDtoUnitEnumEnumMap = {
  AdminFeedBuyRequestDetailResponseDtoUnitEnum.bale: 'bale',
  AdminFeedBuyRequestDetailResponseDtoUnitEnum.ton: 'ton',
  AdminFeedBuyRequestDetailResponseDtoUnitEnum.kg: 'kg',
  AdminFeedBuyRequestDetailResponseDtoUnitEnum.bag: 'bag',
  AdminFeedBuyRequestDetailResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminFeedBuyRequestStatusEnumMap = {
  AdminFeedBuyRequestStatus.open: 'open',
  AdminFeedBuyRequestStatus.closed: 'closed',
  AdminFeedBuyRequestStatus.expired: 'expired',
  AdminFeedBuyRequestStatus.removed: 'removed',
  AdminFeedBuyRequestStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnumEnumMap = {
  AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum.prohibitedItem:
      'prohibited_item',
  AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum.misleading:
      'misleading',
  AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum.offensiveContent:
      'offensive_content',
  AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum.fraud: 'fraud',
  AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum.duplicate:
      'duplicate',
  AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum.other: 'other',
  AdminFeedBuyRequestDetailResponseDtoRemovedReasonCodeEnum
          .unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedPostActionEnumMap = {
  FeedPostAction.remove: 'remove',
  FeedPostAction.restore: 'restore',
  FeedPostAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
