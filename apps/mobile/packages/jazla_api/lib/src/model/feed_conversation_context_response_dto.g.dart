// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_conversation_context_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedConversationContextResponseDto _$FeedConversationContextResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedConversationContextResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'type',
      'id',
      'title',
      'typeName',
      'quantity',
      'imageUrl',
      'status',
      'available',
      'priceHalalasPerUnit',
      'unit',
      'unitWeightKg',
    ],
  );
  final val = FeedConversationContextResponseDto(
    type: $checkedConvert(
      'type',
      (v) => $enumDecode(
        _$FeedConversationContextResponseDtoTypeEnumEnumMap,
        v,
        unknownValue:
            FeedConversationContextResponseDtoTypeEnum.unknownDefaultOpenApi,
      ),
    ),
    id: $checkedConvert('id', (v) => v as String),
    title: $checkedConvert('title', (v) => v as String?),
    typeName: $checkedConvert(
      'typeName',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    quantity: $checkedConvert('quantity', (v) => v as num?),
    imageUrl: $checkedConvert('imageUrl', (v) => v as String?),
    status: $checkedConvert('status', (v) => v as String),
    available: $checkedConvert('available', (v) => v as bool),
    priceHalalasPerUnit: $checkedConvert(
      'priceHalalasPerUnit',
      (v) => v as num?,
    ),
    unit: $checkedConvert(
      'unit',
      (v) => $enumDecodeNullable(
        _$FeedConversationContextResponseDtoUnitEnumEnumMap,
        v,
        unknownValue:
            FeedConversationContextResponseDtoUnitEnum.unknownDefaultOpenApi,
      ),
    ),
    unitWeightKg: $checkedConvert('unitWeightKg', (v) => v as num?),
  );
  return val;
});

Map<String, dynamic> _$FeedConversationContextResponseDtoToJson(
  FeedConversationContextResponseDto instance,
) => <String, dynamic>{
  'type': _$FeedConversationContextResponseDtoTypeEnumEnumMap[instance.type]!,
  'id': instance.id,
  'title': instance.title,
  'typeName': instance.typeName?.toJson(),
  'quantity': instance.quantity,
  'imageUrl': instance.imageUrl,
  'status': instance.status,
  'available': instance.available,
  'priceHalalasPerUnit': instance.priceHalalasPerUnit,
  'unit': _$FeedConversationContextResponseDtoUnitEnumEnumMap[instance.unit],
  'unitWeightKg': instance.unitWeightKg,
};

const _$FeedConversationContextResponseDtoTypeEnumEnumMap = {
  FeedConversationContextResponseDtoTypeEnum.listing: 'feed_listing',
  FeedConversationContextResponseDtoTypeEnum.buyRequest: 'feed_buy_request',
  FeedConversationContextResponseDtoTypeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$FeedConversationContextResponseDtoUnitEnumEnumMap = {
  FeedConversationContextResponseDtoUnitEnum.bale: 'bale',
  FeedConversationContextResponseDtoUnitEnum.ton: 'ton',
  FeedConversationContextResponseDtoUnitEnum.kg: 'kg',
  FeedConversationContextResponseDtoUnitEnum.bag: 'bag',
  FeedConversationContextResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
