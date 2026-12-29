// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_animal_product_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorAnimalProductResponseDto _$VendorAnimalProductResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorAnimalProductResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'nameAr', 'nameEn', 'sizes']);
  final val = VendorAnimalProductResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    nameAr: $checkedConvert('nameAr', (v) => v as String),
    nameEn: $checkedConvert('nameEn', (v) => v as String),
    sizes: $checkedConvert(
      'sizes',
      (v) => (v as List<dynamic>)
          .map(
            (e) => ReservedAnimalSizeResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorAnimalProductResponseDtoToJson(
  VendorAnimalProductResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'nameAr': instance.nameAr,
  'nameEn': instance.nameEn,
  'sizes': instance.sizes.map((e) => e.toJson()).toList(),
};
