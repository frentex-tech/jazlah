// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'conversation_context_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ConversationContextResponseDto _$ConversationContextResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ConversationContextResponseDto', json, ($checkedConvert) {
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
  final val = ConversationContextResponseDto(
    type: $checkedConvert(
      'type',
      (v) => $enumDecode(
        _$ConversationContextTypeEnumMap,
        v,
        unknownValue: ConversationContextType.unknownDefaultOpenApi,
      ),
    ),
    id: $checkedConvert('id', (v) => v as String),
    title: $checkedConvert('title', (v) => v as String?),
    typeName: $checkedConvert(
      'typeName',
      (v) => v == null
          ? null
          : LocalizedTypeNameResponseDto.fromJson(v as Map<String, dynamic>),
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
        _$ConversationContextResponseDtoUnitEnumEnumMap,
        v,
        unknownValue:
            ConversationContextResponseDtoUnitEnum.unknownDefaultOpenApi,
      ),
    ),
    unitWeightKg: $checkedConvert('unitWeightKg', (v) => v as num?),
  );
  return val;
});

Map<String, dynamic> _$ConversationContextResponseDtoToJson(
  ConversationContextResponseDto instance,
) => <String, dynamic>{
  'type': _$ConversationContextTypeEnumMap[instance.type]!,
  'id': instance.id,
  'title': instance.title,
  'typeName': instance.typeName?.toJson(),
  'quantity': instance.quantity,
  'imageUrl': instance.imageUrl,
  'status': instance.status,
  'available': instance.available,
  'priceHalalasPerUnit': instance.priceHalalasPerUnit,
  'unit': _$ConversationContextResponseDtoUnitEnumEnumMap[instance.unit],
  'unitWeightKg': instance.unitWeightKg,
};

const _$ConversationContextTypeEnumMap = {
  ConversationContextType.listing: 'feed_listing',
  ConversationContextType.buyRequest: 'feed_buy_request',
  ConversationContextType.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$ConversationContextResponseDtoUnitEnumEnumMap = {
  ConversationContextResponseDtoUnitEnum.bale: 'bale',
  ConversationContextResponseDtoUnitEnum.ton: 'ton',
  ConversationContextResponseDtoUnitEnum.kg: 'kg',
  ConversationContextResponseDtoUnitEnum.bag: 'bag',
  ConversationContextResponseDtoUnitEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
