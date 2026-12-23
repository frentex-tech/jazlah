// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_products_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionProductsResponseDto _$OccasionProductsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionProductsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = OccasionProductsResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => PublicProductResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionProductsResponseDtoToJson(
  OccasionProductsResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
