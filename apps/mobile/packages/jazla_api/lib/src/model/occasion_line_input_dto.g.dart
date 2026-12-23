// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_line_input_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionLineInputDto _$OccasionLineInputDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionLineInputDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['productId', 'sizeId', 'quantity']);
  final val = OccasionLineInputDto(
    productId: $checkedConvert('productId', (v) => v as String),
    sizeId: $checkedConvert('sizeId', (v) => v as String),
    quantity: $checkedConvert('quantity', (v) => (v as num).toInt()),
    cuttingStyleId: $checkedConvert('cuttingStyleId', (v) => v as String?),
    packaging: $checkedConvert(
      'packaging',
      (v) => $enumDecodeNullable(
        _$OccasionLineInputDtoPackagingEnumEnumMap,
        v,
        unknownValue: OccasionLineInputDtoPackagingEnum.unknownDefaultOpenApi,
      ),
    ),
    exclusionItemIds: $checkedConvert(
      'exclusionItemIds',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    cookDishId: $checkedConvert('cookDishId', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$OccasionLineInputDtoToJson(
  OccasionLineInputDto instance,
) => <String, dynamic>{
  'productId': instance.productId,
  'sizeId': instance.sizeId,
  'quantity': instance.quantity,
  'cuttingStyleId': ?instance.cuttingStyleId,
  'packaging': ?_$OccasionLineInputDtoPackagingEnumEnumMap[instance.packaging],
  'exclusionItemIds': ?instance.exclusionItemIds,
  'cookDishId': ?instance.cookDishId,
};

const _$OccasionLineInputDtoPackagingEnumEnumMap = {
  OccasionLineInputDtoPackagingEnum.trays: 'trays',
  OccasionLineInputDtoPackagingEnum.bags: 'bags',
  OccasionLineInputDtoPackagingEnum.vacuum: 'vacuum',
  OccasionLineInputDtoPackagingEnum.none: 'none',
  OccasionLineInputDtoPackagingEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
