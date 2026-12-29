// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'animal_quote_request_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AnimalQuoteRequestDto _$AnimalQuoteRequestDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AnimalQuoteRequestDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['fulfilment']);
  final val = AnimalQuoteRequestDto(
    fulfilment: $checkedConvert(
      'fulfilment',
      (v) => AnimalFulfilmentInputDto.fromJson(v as Map<String, dynamic>),
    ),
    cuttingStyleId: $checkedConvert('cuttingStyleId', (v) => v as String?),
    packaging: $checkedConvert(
      'packaging',
      (v) => $enumDecodeNullable(
        _$ProductPackagingEnumMap,
        v,
        unknownValue: ProductPackaging.unknownDefaultOpenApi,
      ),
    ),
    exclusionItemIds: $checkedConvert(
      'exclusionItemIds',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    notes: $checkedConvert('notes', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AnimalQuoteRequestDtoToJson(
  AnimalQuoteRequestDto instance,
) => <String, dynamic>{
  'fulfilment': instance.fulfilment.toJson(),
  'cuttingStyleId': ?instance.cuttingStyleId,
  'packaging': ?_$ProductPackagingEnumMap[instance.packaging],
  'exclusionItemIds': ?instance.exclusionItemIds,
  'notes': ?instance.notes,
};

const _$ProductPackagingEnumMap = {
  ProductPackaging.trays: 'trays',
  ProductPackaging.bags: 'bags',
  ProductPackaging.vacuum: 'vacuum',
  ProductPackaging.none: 'none',
  ProductPackaging.unknownDefaultOpenApi: 'unknown_default_open_api',
};
