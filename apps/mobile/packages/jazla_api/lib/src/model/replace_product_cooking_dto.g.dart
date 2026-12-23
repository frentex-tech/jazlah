// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'replace_product_cooking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReplaceProductCookingDto _$ReplaceProductCookingDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReplaceProductCookingDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['cookOptions']);
  final val = ReplaceProductCookingDto(
    cookOptions: $checkedConvert(
      'cookOptions',
      (v) => (v as List<dynamic>)
          .map((e) => CookOptionDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ReplaceProductCookingDtoToJson(
  ReplaceProductCookingDto instance,
) => <String, dynamic>{
  'cookOptions': instance.cookOptions.map((e) => e.toJson()).toList(),
};
