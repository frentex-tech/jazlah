// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_feed_listing_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MyFeedListingResponseDto _$MyFeedListingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('MyFeedListingResponseDto', json, ($checkedConvert) {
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
      'location',
      'distanceKm',
      'images',
      'deliveryAvailable',
      'deliveryNotes',
      'status',
      'expiresAt',
      'seller',
      'createdAt',
      'updatedAt',
      'viewsCount',
      'conversationsCount',
      'allowedActions',
      'removedReasonCode',
      'removedNote',
    ],
  );
  final val = MyFeedListingResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    type: $checkedConvert(
      'type',
      (v) => FeedTypeRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    title: $checkedConvert('title', (v) => v as String),
    description: $checkedConvert('description', (v) => v as String?),
    quantity: $checkedConvert('quantity', (v) => (v as num).toInt()),
    minOrderQuantity: $checkedConvert(
      'minOrderQuantity',
      (v) => (v as num?)?.toInt(),
    ),
    unit: $checkedConvert(
      'unit',
      (v) => $enumDecode(
        _$MyFeedListingResponseDtoUnitEnumEnumMap,
        v,
        unknownValue: MyFeedListingResponseDtoUnitEnum.unknownDefaultOpenApi,
      ),
    ),
    unitWeightKg: $checkedConvert('unitWeightKg', (v) => (v as num?)?.toInt()),
    priceHalalasPerUnit: $checkedConvert(
      'priceHalalasPerUnit',
      (v) => (v as num).toInt(),
    ),
    pricePerKgHalalas: $checkedConvert(
      'pricePerKgHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    city: $checkedConvert('city', (v) => v as String),
    location: $checkedConvert(
      'location',
      (v) => FeedLocationResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    distanceKm: $checkedConvert('distanceKm', (v) => v as num?),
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
        _$MyFeedListingResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: MyFeedListingResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    seller: $checkedConvert(
      'seller',
      (v) => FeedListingSellerResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
    viewsCount: $checkedConvert('viewsCount', (v) => (v as num).toInt()),
    conversationsCount: $checkedConvert(
      'conversationsCount',
      (v) => (v as num).toInt(),
    ),
    allowedActions: $checkedConvert(
      'allowedActions',
      (v) => (v as List<dynamic>)
          .map((e) => $enumDecode(_$FeedListingActionEnumMap, e))
          .toList(),
    ),
    removedReasonCode: $checkedConvert(
      'removedReasonCode',
      (v) => v as String?,
    ),
    removedNote: $checkedConvert('removedNote', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$MyFeedListingResponseDtoToJson(
  MyFeedListingResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type.toJson(),
  'title': instance.title,
  'description': instance.description,
  'quantity': instance.quantity,
  'minOrderQuantity': instance.minOrderQuantity,
  'unit': _$MyFeedListingResponseDtoUnitEnumEnumMap[instance.unit]!,
  'unitWeightKg': instance.unitWeightKg,
  'priceHalalasPerUnit': instance.priceHalalasPerUnit,
  'pricePerKgHalalas': instance.pricePerKgHalalas,
  'city': instance.city,
  'location': instance.location.toJson(),
  'distanceKm': instance.distanceKm,
  'images': instance.images.map((e) => e.toJson()).toList(),
  'deliveryAvailable': instance.deliveryAvailable,
  'deliveryNotes': instance.deliveryNotes,
  'status': _$MyFeedListingResponseDtoStatusEnumEnumMap[instance.status]!,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'seller': instance.seller.toJson(),
  'createdAt': instance.createdAt.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
  'viewsCount': instance.viewsCount,
  'conversationsCount': instance.conversationsCount,
  'allowedActions': instance.allowedActions
      .map((e) => _$FeedListingActionEnumMap[e]!)
      .toList(),
  'removedReasonCode': instance.removedReasonCode,
  'removedNote': instance.removedNote,
};

const _$MyFeedListingResponseDtoUnitEnumEnumMap = {
  MyFeedListingResponseDtoUnitEnum.bale: 'bale',
  MyFeedListingResponseDtoUnitEnum.ton: 'ton',
  MyFeedListingResponseDtoUnitEnum.kg: 'kg',
  MyFeedListingResponseDtoUnitEnum.bag: 'bag',
  MyFeedListingResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$MyFeedListingResponseDtoStatusEnumEnumMap = {
  MyFeedListingResponseDtoStatusEnum.active: 'active',
  MyFeedListingResponseDtoStatusEnum.paused: 'paused',
  MyFeedListingResponseDtoStatusEnum.expired: 'expired',
  MyFeedListingResponseDtoStatusEnum.removed: 'removed',
  MyFeedListingResponseDtoStatusEnum.deleted: 'deleted',
  MyFeedListingResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedListingActionEnumMap = {
  FeedListingAction.edit: 'edit',
  FeedListingAction.pause: 'pause',
  FeedListingAction.resume: 'resume',
  FeedListingAction.renew: 'renew',
  FeedListingAction.delete: 'delete',
  FeedListingAction.unknownDefaultOpenApi: 'unknown_default_open_api',
};
