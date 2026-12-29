// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'animal_packaging_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AnimalPackagingResponseDto _$AnimalPackagingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AnimalPackagingResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'packaging',
      'nameAr',
      'nameEn',
      'priceHalalas',
      'isDefault',
    ],
  );
  final val = AnimalPackagingResponseDto(
    packaging: $checkedConvert(
      'packaging',
      (v) => $enumDecode(
        _$ProductPackagingEnumMap,
        v,
        unknownValue: ProductPackaging.unknownDefaultOpenApi,
      ),
    ),
    nameAr: $checkedConvert('nameAr', (v) => v as String),
    nameEn: $checkedConvert('nameEn', (v) => v as String),
    priceHalalas: $checkedConvert('priceHalalas', (v) => (v as num).toInt()),
    isDefault: $checkedConvert('isDefault', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$AnimalPackagingResponseDtoToJson(
  AnimalPackagingResponseDto instance,
) => <String, dynamic>{
  'packaging': _$ProductPackagingEnumMap[instance.packaging]!,
  'nameAr': instance.nameAr,
  'nameEn': instance.nameEn,
  'priceHalalas': instance.priceHalalas,
  'isDefault': instance.isDefault,
};

const _$ProductPackagingEnumMap = {
  ProductPackaging.trays: 'trays',
  ProductPackaging.bags: 'bags',
  ProductPackaging.vacuum: 'vacuum',
  ProductPackaging.none: 'none',
  ProductPackaging.unknownDefaultOpenApi: 'unknown_default_open_api',
};
