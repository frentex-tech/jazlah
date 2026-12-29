// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reserved_animal_product_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReservedAnimalProductResponseDto _$ReservedAnimalProductResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReservedAnimalProductResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['id', 'nameAr', 'nameEn', 'imageUrl']);
  final val = ReservedAnimalProductResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    nameAr: $checkedConvert('nameAr', (v) => v as String),
    nameEn: $checkedConvert('nameEn', (v) => v as String),
    imageUrl: $checkedConvert('imageUrl', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ReservedAnimalProductResponseDtoToJson(
  ReservedAnimalProductResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'nameAr': instance.nameAr,
  'nameEn': instance.nameEn,
  'imageUrl': instance.imageUrl,
};
