// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_listing_detail_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedListingDetailResponseDto _$FeedListingDetailResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedListingDetailResponseDto', json, ($checkedConvert) {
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
      'createdAt',
      'updatedAt',
      'seller',
      'isMine',
      'canChat',
      'blockedByMe',
      'blockedMe',
    ],
  );
  final val = FeedListingDetailResponseDto(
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
        _$FeedListingDetailResponseDtoUnitEnumEnumMap,
        v,
        unknownValue:
            FeedListingDetailResponseDtoUnitEnum.unknownDefaultOpenApi,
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
        _$FeedListingDetailResponseDtoStatusEnumEnumMap,
        v,
        unknownValue:
            FeedListingDetailResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
    seller: $checkedConvert(
      'seller',
      (v) => FeedListingSellerDetailResponseDto.fromJson(
        v as Map<String, dynamic>,
      ),
    ),
    isMine: $checkedConvert('isMine', (v) => v as bool),
    canChat: $checkedConvert('canChat', (v) => v as bool),
    blockedByMe: $checkedConvert('blockedByMe', (v) => v as bool),
    blockedMe: $checkedConvert('blockedMe', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$FeedListingDetailResponseDtoToJson(
  FeedListingDetailResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type.toJson(),
  'title': instance.title,
  'description': instance.description,
  'quantity': instance.quantity,
  'minOrderQuantity': instance.minOrderQuantity,
  'unit': _$FeedListingDetailResponseDtoUnitEnumEnumMap[instance.unit]!,
  'unitWeightKg': instance.unitWeightKg,
  'priceHalalasPerUnit': instance.priceHalalasPerUnit,
  'pricePerKgHalalas': instance.pricePerKgHalalas,
  'city': instance.city,
  'location': instance.location.toJson(),
  'distanceKm': instance.distanceKm,
  'images': instance.images.map((e) => e.toJson()).toList(),
  'deliveryAvailable': instance.deliveryAvailable,
  'deliveryNotes': instance.deliveryNotes,
  'status': _$FeedListingDetailResponseDtoStatusEnumEnumMap[instance.status]!,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
  'seller': instance.seller.toJson(),
  'isMine': instance.isMine,
  'canChat': instance.canChat,
  'blockedByMe': instance.blockedByMe,
  'blockedMe': instance.blockedMe,
};

const _$FeedListingDetailResponseDtoUnitEnumEnumMap = {
  FeedListingDetailResponseDtoUnitEnum.bale: 'bale',
  FeedListingDetailResponseDtoUnitEnum.ton: 'ton',
  FeedListingDetailResponseDtoUnitEnum.kg: 'kg',
  FeedListingDetailResponseDtoUnitEnum.bag: 'bag',
  FeedListingDetailResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedListingDetailResponseDtoStatusEnumEnumMap = {
  FeedListingDetailResponseDtoStatusEnum.active: 'active',
  FeedListingDetailResponseDtoStatusEnum.paused: 'paused',
  FeedListingDetailResponseDtoStatusEnum.expired: 'expired',
  FeedListingDetailResponseDtoStatusEnum.removed: 'removed',
  FeedListingDetailResponseDtoStatusEnum.deleted: 'deleted',
  FeedListingDetailResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
