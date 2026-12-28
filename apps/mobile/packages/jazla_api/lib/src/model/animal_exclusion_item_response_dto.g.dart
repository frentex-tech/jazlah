// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'animal_exclusion_item_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AnimalExclusionItemResponseDto _$AnimalExclusionItemResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AnimalExclusionItemResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'nameAr', 'nameEn']);
  final val = AnimalExclusionItemResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    nameAr: $checkedConvert('nameAr', (v) => v as String),
    nameEn: $checkedConvert('nameEn', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$AnimalExclusionItemResponseDtoToJson(
  AnimalExclusionItemResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'nameAr': instance.nameAr,
  'nameEn': instance.nameEn,
};
