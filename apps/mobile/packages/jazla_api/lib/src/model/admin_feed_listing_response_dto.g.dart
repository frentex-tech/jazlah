// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_listing_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedListingResponseDto _$AdminFeedListingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedListingResponseDto', json, ($checkedConvert) {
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
      'seller',
      'openReports',
      'removedAt',
      'removedReasonCode',
      'removedNote',
      'createdAt',
      'updatedAt',
    ],
  );
  final val = AdminFeedListingResponseDto(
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
        _$AdminFeedListingResponseDtoUnitEnumEnumMap,
        v,
        unknownValue: AdminFeedListingResponseDtoUnitEnum.unknownDefaultOpenApi,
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
    seller: $checkedConvert(
      'seller',
      (v) =>
          AdminFeedListingSellerResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    openReports: $checkedConvert('openReports', (v) => (v as num).toInt()),
    removedAt: $checkedConvert(
      'removedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    removedReasonCode: $checkedConvert(
      'removedReasonCode',
      (v) => $enumDecodeNullable(
        _$AdminFeedListingResponseDtoRemovedReasonCodeEnumEnumMap,
        v,
        unknownValue: AdminFeedListingResponseDtoRemovedReasonCodeEnum
            .unknownDefaultOpenApi,
      ),
    ),
    removedNote: $checkedConvert('removedNote', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedListingResponseDtoToJson(
  AdminFeedListingResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type.toJson(),
  'title': instance.title,
  'description': instance.description,
  'quantity': instance.quantity,
  'minOrderQuantity': instance.minOrderQuantity,
  'unit': _$AdminFeedListingResponseDtoUnitEnumEnumMap[instance.unit]!,
  'unitWeightKg': instance.unitWeightKg,
  'priceHalalasPerUnit': instance.priceHalalasPerUnit,
  'pricePerKgHalalas': instance.pricePerKgHalalas,
  'city': instance.city,
  'images': instance.images.map((e) => e.toJson()).toList(),
  'deliveryAvailable': instance.deliveryAvailable,
  'deliveryNotes': instance.deliveryNotes,
  'status': _$AdminFeedListingStatusEnumMap[instance.status]!,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'seller': instance.seller.toJson(),
  'openReports': instance.openReports,
  'removedAt': instance.removedAt?.toIso8601String(),
  'removedReasonCode':
      _$AdminFeedListingResponseDtoRemovedReasonCodeEnumEnumMap[instance
          .removedReasonCode],
  'removedNote': instance.removedNote,
  'createdAt': instance.createdAt.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
};

const _$AdminFeedListingResponseDtoUnitEnumEnumMap = {
  AdminFeedListingResponseDtoUnitEnum.bale: 'bale',
  AdminFeedListingResponseDtoUnitEnum.ton: 'ton',
  AdminFeedListingResponseDtoUnitEnum.kg: 'kg',
  AdminFeedListingResponseDtoUnitEnum.bag: 'bag',
  AdminFeedListingResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$AdminFeedListingStatusEnumMap = {
  AdminFeedListingStatus.active: 'active',
  AdminFeedListingStatus.paused: 'paused',
  AdminFeedListingStatus.expired: 'expired',
  AdminFeedListingStatus.removed: 'removed',
  AdminFeedListingStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$AdminFeedListingResponseDtoRemovedReasonCodeEnumEnumMap = {
  AdminFeedListingResponseDtoRemovedReasonCodeEnum.prohibitedItem:
      'prohibited_item',
  AdminFeedListingResponseDtoRemovedReasonCodeEnum.misleading: 'misleading',
  AdminFeedListingResponseDtoRemovedReasonCodeEnum.offensiveContent:
      'offensive_content',
  AdminFeedListingResponseDtoRemovedReasonCodeEnum.fraud: 'fraud',
  AdminFeedListingResponseDtoRemovedReasonCodeEnum.duplicate: 'duplicate',
  AdminFeedListingResponseDtoRemovedReasonCodeEnum.other: 'other',
  AdminFeedListingResponseDtoRemovedReasonCodeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
