// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_job_item_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingJobItemResponseDto _$CookingJobItemResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingJobItemResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['dish', 'quantity', 'servings', 'notes'],
  );
  final val = CookingJobItemResponseDto(
    dish: $checkedConvert(
      'dish',
      (v) => CookingNamedRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    quantity: $checkedConvert('quantity', (v) => (v as num).toInt()),
    servings: $checkedConvert('servings', (v) => (v as num).toInt()),
    notes: $checkedConvert('notes', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CookingJobItemResponseDtoToJson(
  CookingJobItemResponseDto instance,
) => <String, dynamic>{
  'dish': instance.dish.toJson(),
  'quantity': instance.quantity,
  'servings': instance.servings,
  'notes': instance.notes,
};
