// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'register_reserved_animal_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RegisterReservedAnimalDto _$RegisterReservedAnimalDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RegisterReservedAnimalDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'productId',
      'sizeId',
      'tagNumber',
      'agreedPriceHalalas',
      'depositHalalas',
    ],
  );
  final val = RegisterReservedAnimalDto(
    productId: $checkedConvert('productId', (v) => v as String),
    sizeId: $checkedConvert('sizeId', (v) => v as String),
    tagNumber: $checkedConvert('tagNumber', (v) => v as String),
    weightKg: $checkedConvert('weightKg', (v) => v as num?),
    ageMonths: $checkedConvert('ageMonths', (v) => (v as num?)?.toInt()),
    photoMediaId: $checkedConvert('photoMediaId', (v) => v as String?),
    agreedPriceHalalas: $checkedConvert(
      'agreedPriceHalalas',
      (v) => (v as num).toInt(),
    ),
    depositHalalas: $checkedConvert(
      'depositHalalas',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$RegisterReservedAnimalDtoToJson(
  RegisterReservedAnimalDto instance,
) => <String, dynamic>{
  'productId': instance.productId,
  'sizeId': instance.sizeId,
  'tagNumber': instance.tagNumber,
  'weightKg': ?instance.weightKg,
  'ageMonths': ?instance.ageMonths,
  'photoMediaId': ?instance.photoMediaId,
  'agreedPriceHalalas': instance.agreedPriceHalalas,
  'depositHalalas': instance.depositHalalas,
};
