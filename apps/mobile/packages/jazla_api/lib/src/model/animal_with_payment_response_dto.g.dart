// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'animal_with_payment_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AnimalWithPaymentResponseDto _$AnimalWithPaymentResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AnimalWithPaymentResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['animal', 'payment']);
  final val = AnimalWithPaymentResponseDto(
    animal: $checkedConvert(
      'animal',
      (v) => ReservedAnimalResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    payment: $checkedConvert(
      'payment',
      (v) => v == null
          ? null
          : PaymentResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AnimalWithPaymentResponseDtoToJson(
  AnimalWithPaymentResponseDto instance,
) => <String, dynamic>{
  'animal': instance.animal.toJson(),
  'payment': instance.payment?.toJson(),
};
