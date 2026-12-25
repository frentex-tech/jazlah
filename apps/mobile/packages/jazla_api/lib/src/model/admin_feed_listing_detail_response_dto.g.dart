// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_listing_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedListingDetailResponseDto _$AdminFeedListingDetailResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedListingDetailResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'type',
      'title',
      'description',
      'quantity',
      'minOrderQuantity',
      'unit',
      'unitWeightKg',
      'priceHalalasPerUnit',
      'pricePerKgHalalas',
      'city',
      'images',
      'deliveryAvailable',
      'deliveryNotes',
      'status',
      'expiresAt',
      'openReports',
      'removedAt',
      'removedReasonCode',
      'removedNote',
      'createdAt',
      'updatedAt',
      'seller',
      'removedBy',
      'reports',
      'allowedActions',
    ],
  );
  final val = AdminFeedListingDetailResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    type: $checkedConvert(
      'type',
      (v) => FeedTypeRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    title: $checkedConvert('title', (v) => v as String),
    description: $checkedConvert('description', (v) => v as String?),
    quantity: $checkedConvert('quantity', (v) => v as num),
    minOrderQuantity: $checkedConvert('minOrderQuantity', (v) => v as num?),
    unit: $checkedConvert(
      'unit',
      (v) => $enumDecode(
        _$AdminFeedListingDetailResponseDtoUnitEnumEnumMap,
        v,
        unknownValue:
            AdminFeedListingDetailResponseDtoUnitEnum.unknownDefaultOpenApi,
      ),
    ),
    unitWeightKg: $checkedConvert('unitWeightKg', (v) => v as num?),
    priceHalalasPerUnit: $checkedConvert(
      'priceHalalasPerUnit',
      (v) => (v as num).toInt(),
    ),
    pricePerKgHalalas: $checkedConvert(
      'pricePerKgHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    city: $checkedConvert('city', (v) => v as String),
    images: $checkedConvert(
      'images',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                FeedListingImageResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    deliveryAvailable: $checkedConvert('deliveryAvailable', (v) => v as bool),
    deliveryNotes: $checkedConvert('deliveryNotes', (v) => v as String?),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdminFeedListingStatusEnumMap,
        v,
        unknownValue: AdminFeedListingStatus.unknownDefaultOpenApi,
      ),
    ),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    openReports: $checkedConvert('openReports', (v) => (v as num).toInt()),
    removedAt: $checkedConvert(
      'removedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    removedReasonCode: $checkedConvert(
      'removedReasonCode',
      (v) => $enumDecodeNullable(
        _$AdminFeedListingDetailResponseDtoRemovedReasonCodeEnumEnumMap,
        v,
        unknownValue: AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum
            .unknownDefaultOpenApi,
      ),
    ),
    removedNote: $checkedConvert('removedNote', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
    seller: $checkedConvert(
      'seller',
      (v) => AdminFeedListingSellerDetailResponseDto.fromJson(
        v as Map<String, dynamic>,
      ),
    ),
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

Map<String, dynamic> _$AdminFeedListingDetailResponseDtoToJson(
  AdminFeedListingDetailResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type.toJson(),
  'title': instance.title,
  'description': instance.description,
  'quantity': instance.quantity,
  'minOrderQuantity': instance.minOrderQuantity,
  'unit': _$AdminFeedListingDetailResponseDtoUnitEnumEnumMap[instance.unit]!,
  'unitWeightKg': instance.unitWeightKg,
  'priceHalalasPerUnit': instance.priceHalalasPerUnit,
  'pricePerKgHalalas': instance.pricePerKgHalalas,
  'city': instance.city,
  'images': instance.images.map((e) => e.toJson()).toList(),
  'deliveryAvailable': instance.deliveryAvailable,
  'deliveryNotes': instance.deliveryNotes,
  'status': _$AdminFeedListingStatusEnumMap[instance.status]!,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'openReports': instance.openReports,
  'removedAt': instance.removedAt?.toIso8601String(),
  'removedReasonCode':
      _$AdminFeedListingDetailResponseDtoRemovedReasonCodeEnumEnumMap[instance
          .removedReasonCode],
  'removedNote': instance.removedNote,
  'createdAt': instance.createdAt.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
  'seller': instance.seller.toJson(),
  'removedBy': instance.removedBy?.toJson(),
  'reports': instance.reports.map((e) => e.toJson()).toList(),
  'allowedActions': instance.allowedActions
      .map((e) => _$FeedPostActionEnumMap[e]!)
      .toList(),
};

const _$AdminFeedListingDetailResponseDtoUnitEnumEnumMap = {
  AdminFeedListingDetailResponseDtoUnitEnum.bale: 'bale',
  AdminFeedListingDetailResponseDtoUnitEnum.ton: 'ton',
  AdminFeedListingDetailResponseDtoUnitEnum.kg: 'kg',
  AdminFeedListingDetailResponseDtoUnitEnum.bag: 'bag',
  AdminFeedListingDetailResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminFeedListingStatusEnumMap = {
  AdminFeedListingStatus.active: 'active',
  AdminFeedListingStatus.paused: 'paused',
  AdminFeedListingStatus.expired: 'expired',
  AdminFeedListingStatus.removed: 'removed',
  AdminFeedListingStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$AdminFeedListingDetailResponseDtoRemovedReasonCodeEnumEnumMap = {
  AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum.prohibitedItem:
      'prohibited_item',
  AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum.misleading:
      'misleading',
  AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum.offensiveContent:
      'offensive_content',
  AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum.fraud: 'fraud',
  AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum.duplicate: 'duplicate',
  AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum.other: 'other',
  AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedPostActionEnumMap = {
  FeedPostAction.remove: 'remove',
  FeedPostAction.restore: 'restore',
  FeedPostAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
