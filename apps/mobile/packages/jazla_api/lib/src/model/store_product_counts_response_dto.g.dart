// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'store_product_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoreProductCountsResponseDto _$StoreProductCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StoreProductCountsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['total', 'published']);
  final val = StoreProductCountsResponseDto(
    total: $checkedConvert('total', (v) => v as num),
    published: $checkedConvert('published', (v) => v as num),
  );
  return val;
});

Map<String, dynamic> _$StoreProductCountsResponseDtoToJson(
  StoreProductCountsResponseDto instance,
) => <String, dynamic>{
  'total': instance.total,
  'published': instance.published,
};
