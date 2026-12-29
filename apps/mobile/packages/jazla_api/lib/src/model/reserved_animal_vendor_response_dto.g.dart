// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reserved_animal_vendor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReservedAnimalVendorResponseDto _$ReservedAnimalVendorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReservedAnimalVendorResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['id', 'nameAr', 'nameEn', 'isPlatform'],
  );
  final val = ReservedAnimalVendorResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    nameAr: $checkedConvert('nameAr', (v) => v as String),
    nameEn: $checkedConvert('nameEn', (v) => v as String),
    isPlatform: $checkedConvert('isPlatform', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$ReservedAnimalVendorResponseDtoToJson(
  ReservedAnimalVendorResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'nameAr': instance.nameAr,
  'nameEn': instance.nameEn,
  'isPlatform': instance.isPlatform,
};
