// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_charity_sacrifice_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateCharitySacrificeDto _$CreateCharitySacrificeDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateCharitySacrificeDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['animal', 'totalShares', 'priceHalalasPerShare'],
  );
  final val = CreateCharitySacrificeDto(
    animal: $checkedConvert(
      'animal',
      (v) => $enumDecode(
        _$CharityAnimalEnumMap,
        v,
        unknownValue: CharityAnimal.unknownDefaultOpenApi,
      ),
    ),
    totalShares: $checkedConvert('totalShares', (v) => (v as num).toInt()),
    priceHalalasPerShare: $checkedConvert(
      'priceHalalasPerShare',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CreateCharitySacrificeDtoToJson(
  CreateCharitySacrificeDto instance,
) => <String, dynamic>{
  'animal': _$CharityAnimalEnumMap[instance.animal]!,
  'totalShares': instance.totalShares,
  'priceHalalasPerShare': instance.priceHalalasPerShare,
};

const _$CharityAnimalEnumMap = {
  CharityAnimal.camel: 'camel',
  CharityAnimal.cow: 'cow',
  CharityAnimal.sheep: 'sheep',
  CharityAnimal.unknownDefaultOpenApi: 'unknown_default_open_api',
};
