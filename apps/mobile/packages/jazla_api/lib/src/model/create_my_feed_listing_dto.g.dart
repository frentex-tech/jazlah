// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_my_feed_listing_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateMyFeedListingDto _$CreateMyFeedListingDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateMyFeedListingDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'typeId',
      'title',
      'quantity',
      'unit',
      'priceHalalasPerUnit',
      'city',
      'location',
      'imageMediaIds',
      'deliveryAvailable',
    ],
  );
  final val = CreateMyFeedListingDto(
    typeId: $checkedConvert('typeId', (v) => v as String),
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
        _$CreateMyFeedListingDtoUnitEnumEnumMap,
        v,
        unknownValue: CreateMyFeedListingDtoUnitEnum.unknownDefaultOpenApi,
      ),
    ),
    unitWeightKg: $checkedConvert('unitWeightKg', (v) => (v as num?)?.toInt()),
    priceHalalasPerUnit: $checkedConvert(
      'priceHalalasPerUnit',
      (v) => (v as num).toInt(),
    ),
    city: $checkedConvert('city', (v) => v as String),
    location: $checkedConvert(
      'location',
      (v) => FeedLocationDto.fromJson(v as Map<String, dynamic>),
    ),
    imageMediaIds: $checkedConvert(
      'imageMediaIds',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
    deliveryAvailable: $checkedConvert('deliveryAvailable', (v) => v as bool),
    deliveryNotes: $checkedConvert('deliveryNotes', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CreateMyFeedListingDtoToJson(
  CreateMyFeedListingDto instance,
) => <String, dynamic>{
  'typeId': instance.typeId,
  'title': instance.title,
  'description': ?instance.description,
  'quantity': instance.quantity,
  'minOrderQuantity': ?instance.minOrderQuantity,
  'unit': _$CreateMyFeedListingDtoUnitEnumEnumMap[instance.unit]!,
  'unitWeightKg': ?instance.unitWeightKg,
  'priceHalalasPerUnit': instance.priceHalalasPerUnit,
  'city': instance.city,
  'location': instance.location.toJson(),
  'imageMediaIds': instance.imageMediaIds,
  'deliveryAvailable': instance.deliveryAvailable,
  'deliveryNotes': ?instance.deliveryNotes,
};

const _$CreateMyFeedListingDtoUnitEnumEnumMap = {
  CreateMyFeedListingDtoUnitEnum.bale: 'bale',
  CreateMyFeedListingDtoUnitEnum.ton: 'ton',
  CreateMyFeedListingDtoUnitEnum.kg: 'kg',
  CreateMyFeedListingDtoUnitEnum.bag: 'bag',
  CreateMyFeedListingDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
