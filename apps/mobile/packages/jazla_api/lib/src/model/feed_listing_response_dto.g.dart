// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_listing_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedListingResponseDto _$FeedListingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedListingResponseDto', json, ($checkedConvert) {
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
    ],
  );
  final val = FeedListingResponseDto(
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
        _$FeedListingResponseDtoUnitEnumEnumMap,
        v,
        unknownValue: FeedListingResponseDtoUnitEnum.unknownDefaultOpenApi,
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
        _$FeedListingResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: FeedListingResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    expiresAt: $checkedConvert('expiresAt', (v) => DateTime.parse(v as String)),
    seller: $checkedConvert(
      'seller',
      (v) => FeedListingSellerResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$FeedListingResponseDtoToJson(
  FeedListingResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type.toJson(),
  'title': instance.title,
  'description': instance.description,
  'quantity': instance.quantity,
  'minOrderQuantity': instance.minOrderQuantity,
  'unit': _$FeedListingResponseDtoUnitEnumEnumMap[instance.unit]!,
  'unitWeightKg': instance.unitWeightKg,
  'priceHalalasPerUnit': instance.priceHalalasPerUnit,
  'pricePerKgHalalas': instance.pricePerKgHalalas,
  'city': instance.city,
  'location': instance.location.toJson(),
  'distanceKm': instance.distanceKm,
  'images': instance.images.map((e) => e.toJson()).toList(),
  'deliveryAvailable': instance.deliveryAvailable,
  'deliveryNotes': instance.deliveryNotes,
  'status': _$FeedListingResponseDtoStatusEnumEnumMap[instance.status]!,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'seller': instance.seller.toJson(),
  'createdAt': instance.createdAt.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
};

const _$FeedListingResponseDtoUnitEnumEnumMap = {
  FeedListingResponseDtoUnitEnum.bale: 'bale',
  FeedListingResponseDtoUnitEnum.ton: 'ton',
  FeedListingResponseDtoUnitEnum.kg: 'kg',
  FeedListingResponseDtoUnitEnum.bag: 'bag',
  FeedListingResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedListingResponseDtoStatusEnumEnumMap = {
  FeedListingResponseDtoStatusEnum.active: 'active',
  FeedListingResponseDtoStatusEnum.paused: 'paused',
  FeedListingResponseDtoStatusEnum.expired: 'expired',
  FeedListingResponseDtoStatusEnum.removed: 'removed',
  FeedListingResponseDtoStatusEnum.deleted: 'deleted',
  FeedListingResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
