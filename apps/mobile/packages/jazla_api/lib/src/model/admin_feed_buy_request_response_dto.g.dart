// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_buy_request_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedBuyRequestResponseDto _$AdminFeedBuyRequestResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedBuyRequestResponseDto', json, ($checkedConvert) {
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
    ],
  );
  final val = AdminFeedBuyRequestResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    type: $checkedConvert(
      'type',
      (v) => FeedTypeRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    quantity: $checkedConvert('quantity', (v) => v as num),
    unit: $checkedConvert(
      'unit',
      (v) => $enumDecode(
        _$AdminFeedBuyRequestResponseDtoUnitEnumEnumMap,
        v,
        unknownValue:
            AdminFeedBuyRequestResponseDtoUnitEnum.unknownDefaultOpenApi,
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
        _$AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnumEnumMap,
        v,
        unknownValue: AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnum
            .unknownDefaultOpenApi,
      ),
    ),
    removedNote: $checkedConvert('removedNote', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedBuyRequestResponseDtoToJson(
  AdminFeedBuyRequestResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type.toJson(),
  'quantity': instance.quantity,
  'unit': _$AdminFeedBuyRequestResponseDtoUnitEnumEnumMap[instance.unit]!,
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
      _$AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnumEnumMap[instance
          .removedReasonCode],
  'removedNote': instance.removedNote,
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$AdminFeedBuyRequestResponseDtoUnitEnumEnumMap = {
  AdminFeedBuyRequestResponseDtoUnitEnum.bale: 'bale',
  AdminFeedBuyRequestResponseDtoUnitEnum.ton: 'ton',
  AdminFeedBuyRequestResponseDtoUnitEnum.kg: 'kg',
  AdminFeedBuyRequestResponseDtoUnitEnum.bag: 'bag',
  AdminFeedBuyRequestResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminFeedBuyRequestStatusEnumMap = {
  AdminFeedBuyRequestStatus.open: 'open',
  AdminFeedBuyRequestStatus.closed: 'closed',
  AdminFeedBuyRequestStatus.expired: 'expired',
  AdminFeedBuyRequestStatus.removed: 'removed',
  AdminFeedBuyRequestStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnumEnumMap = {
  AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnum.prohibitedItem:
      'prohibited_item',
  AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnum.misleading: 'misleading',
  AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnum.offensiveContent:
      'offensive_content',
  AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnum.fraud: 'fraud',
  AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnum.duplicate: 'duplicate',
  AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnum.other: 'other',
  AdminFeedBuyRequestResponseDtoRemovedReasonCodeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
