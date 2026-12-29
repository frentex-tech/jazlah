// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_animal_products_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorAnimalProductsResponseDto _$VendorAnimalProductsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorAnimalProductsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = VendorAnimalProductsResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VendorAnimalProductResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorAnimalProductsResponseDtoToJson(
  VendorAnimalProductsResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
