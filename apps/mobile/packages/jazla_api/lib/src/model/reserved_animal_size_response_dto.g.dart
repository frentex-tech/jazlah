// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reserved_animal_size_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReservedAnimalSizeResponseDto _$ReservedAnimalSizeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReservedAnimalSizeResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'nameAr', 'nameEn']);
  final val = ReservedAnimalSizeResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    nameAr: $checkedConvert('nameAr', (v) => v as String),
    nameEn: $checkedConvert('nameEn', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ReservedAnimalSizeResponseDtoToJson(
  ReservedAnimalSizeResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'nameAr': instance.nameAr,
  'nameEn': instance.nameEn,
};
