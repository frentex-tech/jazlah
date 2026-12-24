// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product_cooking_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProductCookingResponseDto _$ProductCookingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ProductCookingResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['productId', 'cookOptions']);
  final val = ProductCookingResponseDto(
    productId: $checkedConvert('productId', (v) => v as String),
    cookOptions: $checkedConvert(
      'cookOptions',
      (v) => (v as List<dynamic>)
          .map(
            (e) => ProductCookOptionResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ProductCookingResponseDtoToJson(
  ProductCookingResponseDto instance,
) => <String, dynamic>{
  'productId': instance.productId,
  'cookOptions': instance.cookOptions.map((e) => e.toJson()).toList(),
};
