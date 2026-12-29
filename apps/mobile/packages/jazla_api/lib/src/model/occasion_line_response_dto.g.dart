// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_line_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionLineResponseDto _$OccasionLineResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionLineResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'productId',
      'name',
      'imageUrl',
      'size',
      'cutting',
      'packaging',
      'exclusions',
      'cookDish',
      'quantity',
      'estimateUnitPriceHalalas',
      'unitPriceHalalas',
      'cookExtraHalalas',
      'totalHalalas',
    ],
  );
  final val = OccasionLineResponseDto(
    id: $checkedConvert('id', (v) => v as String?),
    productId: $checkedConvert('productId', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    imageUrl: $checkedConvert('imageUrl', (v) => v as String?),
    size: $checkedConvert(
      'size',
      (v) => OccasionLineSizeResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    cutting: $checkedConvert(
      'cutting',
      (v) => v == null
          ? null
          : OccasionNamedResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    packaging: $checkedConvert(
      'packaging',
      (v) => $enumDecodeNullable(
        _$OccasionLineResponseDtoPackagingEnumEnumMap,
        v,
        unknownValue:
            OccasionLineResponseDtoPackagingEnum.unknownDefaultOpenApi,
      ),
    ),
    exclusions: $checkedConvert(
      'exclusions',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OccasionNamedResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    cookDish: $checkedConvert(
      'cookDish',
      (v) => v == null
          ? null
          : OccasionCookDishResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    quantity: $checkedConvert('quantity', (v) => (v as num).toInt()),
    estimateUnitPriceHalalas: $checkedConvert(
      'estimateUnitPriceHalalas',
      (v) => (v as num).toInt(),
    ),
    unitPriceHalalas: $checkedConvert(
      'unitPriceHalalas',
      (v) => (v as num).toInt(),
    ),
    cookExtraHalalas: $checkedConvert(
      'cookExtraHalalas',
      (v) => (v as num).toInt(),
    ),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    reservedAnimalId: $checkedConvert('reservedAnimalId', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$OccasionLineResponseDtoToJson(
  OccasionLineResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'productId': instance.productId,
  'name': instance.name.toJson(),
  'imageUrl': instance.imageUrl,
  'size': instance.size.toJson(),
  'cutting': instance.cutting?.toJson(),
  'packaging':
      _$OccasionLineResponseDtoPackagingEnumEnumMap[instance.packaging],
  'exclusions': instance.exclusions.map((e) => e.toJson()).toList(),
  'cookDish': instance.cookDish?.toJson(),
  'quantity': instance.quantity,
  'estimateUnitPriceHalalas': instance.estimateUnitPriceHalalas,
  'unitPriceHalalas': instance.unitPriceHalalas,
  'cookExtraHalalas': instance.cookExtraHalalas,
  'totalHalalas': instance.totalHalalas,
  'reservedAnimalId': ?instance.reservedAnimalId,
};

const _$OccasionLineResponseDtoPackagingEnumEnumMap = {
  OccasionLineResponseDtoPackagingEnum.trays: 'trays',
  OccasionLineResponseDtoPackagingEnum.bags: 'bags',
  OccasionLineResponseDtoPackagingEnum.vacuum: 'vacuum',
  OccasionLineResponseDtoPackagingEnum.none: 'none',
  OccasionLineResponseDtoPackagingEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
