// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reserved_animal_customer_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReservedAnimalCustomerResponseDto _$ReservedAnimalCustomerResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReservedAnimalCustomerResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'phone']);
  final val = ReservedAnimalCustomerResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    phone: $checkedConvert('phone', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ReservedAnimalCustomerResponseDtoToJson(
  ReservedAnimalCustomerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
};
