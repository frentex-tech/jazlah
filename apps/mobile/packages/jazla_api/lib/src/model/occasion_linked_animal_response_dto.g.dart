// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_linked_animal_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionLinkedAnimalResponseDto _$OccasionLinkedAnimalResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionLinkedAnimalResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'product',
      'size',
      'tagNumber',
      'agreedPriceHalalas',
      'depositHalalas',
      'visitFeeCreditHalalas',
      'prepaidHalalas',
    ],
  );
  final val = OccasionLinkedAnimalResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    product: $checkedConvert(
      'product',
      (v) => OccasionAnimalRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    size: $checkedConvert(
      'size',
      (v) => OccasionAnimalRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    tagNumber: $checkedConvert('tagNumber', (v) => v as String),
    agreedPriceHalalas: $checkedConvert(
      'agreedPriceHalalas',
      (v) => (v as num).toInt(),
    ),
    depositHalalas: $checkedConvert(
      'depositHalalas',
      (v) => (v as num).toInt(),
    ),
    visitFeeCreditHalalas: $checkedConvert(
      'visitFeeCreditHalalas',
      (v) => (v as num).toInt(),
    ),
    prepaidHalalas: $checkedConvert(
      'prepaidHalalas',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionLinkedAnimalResponseDtoToJson(
  OccasionLinkedAnimalResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'product': instance.product.toJson(),
  'size': instance.size.toJson(),
  'tagNumber': instance.tagNumber,
  'agreedPriceHalalas': instance.agreedPriceHalalas,
  'depositHalalas': instance.depositHalalas,
  'visitFeeCreditHalalas': instance.visitFeeCreditHalalas,
  'prepaidHalalas': instance.prepaidHalalas,
};
