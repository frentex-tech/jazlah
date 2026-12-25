// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_feed_buy_request_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateFeedBuyRequestDto _$CreateFeedBuyRequestDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateFeedBuyRequestDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['typeId', 'quantity', 'unit', 'city']);
  final val = CreateFeedBuyRequestDto(
    typeId: $checkedConvert('typeId', (v) => v as String),
    quantity: $checkedConvert('quantity', (v) => v as num),
    unit: $checkedConvert(
      'unit',
      (v) => $enumDecode(
        _$FeedUnitEnumMap,
        v,
        unknownValue: FeedUnit.unknownDefaultOpenApi,
      ),
    ),
    unitWeightKg: $checkedConvert('unitWeightKg', (v) => v as num?),
    budgetHalalasPerUnit: $checkedConvert(
      'budgetHalalasPerUnit',
      (v) => v as num?,
    ),
    city: $checkedConvert('city', (v) => v as String),
    location: $checkedConvert(
      'location',
      (v) => v == null
          ? null
          : FeedLocationDto.fromJson(v as Map<String, dynamic>),
    ),
    neededBy: $checkedConvert(
      'neededBy',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    notes: $checkedConvert('notes', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CreateFeedBuyRequestDtoToJson(
  CreateFeedBuyRequestDto instance,
) => <String, dynamic>{
  'typeId': instance.typeId,
  'quantity': instance.quantity,
  'unit': _$FeedUnitEnumMap[instance.unit]!,
  'unitWeightKg': ?instance.unitWeightKg,
  'budgetHalalasPerUnit': ?instance.budgetHalalasPerUnit,
  'city': instance.city,
  'location': ?instance.location?.toJson(),
  'neededBy': ?instance.neededBy?.toIso8601String(),
  'notes': ?instance.notes,
};

const _$FeedUnitEnumMap = {
  FeedUnit.bale: 'bale',
  FeedUnit.ton: 'ton',
  FeedUnit.kg: 'kg',
  FeedUnit.bag: 'bag',
  FeedUnit.unknownDefaultOpenApi: 'unknown_default_open_api',
};
