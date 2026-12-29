// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'animal_cutting_style_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AnimalCuttingStyleResponseDto _$AnimalCuttingStyleResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AnimalCuttingStyleResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'nameAr', 'nameEn', 'isDefault']);
  final val = AnimalCuttingStyleResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    nameAr: $checkedConvert('nameAr', (v) => v as String),
    nameEn: $checkedConvert('nameEn', (v) => v as String),
    isDefault: $checkedConvert('isDefault', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$AnimalCuttingStyleResponseDtoToJson(
  AnimalCuttingStyleResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'nameAr': instance.nameAr,
  'nameEn': instance.nameEn,
  'isDefault': instance.isDefault,
};
