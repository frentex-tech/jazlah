// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product_card_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProductCardResponseDto _$ProductCardResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ProductCardResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'vendor',
      'name',
      'categoryId',
      'meatTypeId',
      'status',
      'isAvailable',
      'minPriceHalalas',
      'coverUrl',
      'createdAt',
    ],
  );
  final val = ProductCardResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    vendor: $checkedConvert(
      'vendor',
      (v) => ProductVendorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    categoryId: $checkedConvert('categoryId', (v) => v as String),
    meatTypeId: $checkedConvert('meatTypeId', (v) => v as String?),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$ProductCardResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: ProductCardResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    isAvailable: $checkedConvert('isAvailable', (v) => v as bool),
    minPriceHalalas: $checkedConvert('minPriceHalalas', (v) => v as num?),
    coverUrl: $checkedConvert('coverUrl', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    ratingAvg: $checkedConvert('ratingAvg', (v) => v as num?),
    ratingCount: $checkedConvert('ratingCount', (v) => (v as num?)?.toInt()),
    pointsToEarn: $checkedConvert('pointsToEarn', (v) => (v as num?)?.toInt()),
    minPriceWeightGrams: $checkedConvert(
      'minPriceWeightGrams',
      (v) => (v as num?)?.toInt(),
    ),
    orderType: $checkedConvert(
      'orderType',
      (v) => $enumDecodeNullable(
        _$ProductCardResponseDtoOrderTypeEnumEnumMap,
        v,
        unknownValue: ProductCardResponseDtoOrderTypeEnum.unknownDefaultOpenApi,
      ),
    ),
    dishId: $checkedConvert('dishId', (v) => v as String?),
    dish: $checkedConvert(
      'dish',
      (v) => v == null
          ? null
          : ProductDishResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    servesPeople: $checkedConvert('servesPeople', (v) => (v as num?)?.toInt()),
    cookReadyDate: $checkedConvert(
      'cookReadyDate',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    readyInMinutes: $checkedConvert(
      'readyInMinutes',
      (v) => (v as num?)?.toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ProductCardResponseDtoToJson(
  ProductCardResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'vendor': instance.vendor.toJson(),
  'name': instance.name.toJson(),
  'categoryId': instance.categoryId,
  'meatTypeId': instance.meatTypeId,
  'status': _$ProductCardResponseDtoStatusEnumEnumMap[instance.status]!,
  'isAvailable': instance.isAvailable,
  'minPriceHalalas': instance.minPriceHalalas,
  'coverUrl': instance.coverUrl,
  'createdAt': instance.createdAt.toIso8601String(),
  'ratingAvg': ?instance.ratingAvg,
  'ratingCount': ?instance.ratingCount,
  'pointsToEarn': ?instance.pointsToEarn,
  'minPriceWeightGrams': ?instance.minPriceWeightGrams,
  'orderType':
      ?_$ProductCardResponseDtoOrderTypeEnumEnumMap[instance.orderType],
  'dishId': ?instance.dishId,
  'dish': ?instance.dish?.toJson(),
  'servesPeople': ?instance.servesPeople,
  'cookReadyDate': ?instance.cookReadyDate?.toIso8601String(),
  'readyInMinutes': ?instance.readyInMinutes,
};

const _$ProductCardResponseDtoStatusEnumEnumMap = {
  ProductCardResponseDtoStatusEnum.draft: 'draft',
  ProductCardResponseDtoStatusEnum.pendingReview: 'pending_review',
  ProductCardResponseDtoStatusEnum.published: 'published',
  ProductCardResponseDtoStatusEnum.rejected: 'rejected',
  ProductCardResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$ProductCardResponseDtoOrderTypeEnumEnumMap = {
  ProductCardResponseDtoOrderTypeEnum.readyMeat: 'ready_meat',
  ProductCardResponseDtoOrderTypeEnum.cooked: 'cooked',
  ProductCardResponseDtoOrderTypeEnum.adha: 'adha',
  ProductCardResponseDtoOrderTypeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
