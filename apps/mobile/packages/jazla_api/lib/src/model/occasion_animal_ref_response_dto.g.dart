// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_animal_ref_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionAnimalRefResponseDto _$OccasionAnimalRefResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionAnimalRefResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'nameAr', 'nameEn']);
  final val = OccasionAnimalRefResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    nameAr: $checkedConvert('nameAr', (v) => v as String),
    nameEn: $checkedConvert('nameEn', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$OccasionAnimalRefResponseDtoToJson(
  OccasionAnimalRefResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'nameAr': instance.nameAr,
  'nameEn': instance.nameEn,
};
