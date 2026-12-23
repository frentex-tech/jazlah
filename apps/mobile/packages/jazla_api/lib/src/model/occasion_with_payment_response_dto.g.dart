// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_with_payment_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionWithPaymentResponseDto _$OccasionWithPaymentResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionWithPaymentResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['occasion', 'payment']);
  final val = OccasionWithPaymentResponseDto(
    occasion: $checkedConvert(
      'occasion',
      (v) => OccasionResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    payment: $checkedConvert(
      'payment',
      (v) => PaymentResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionWithPaymentResponseDtoToJson(
  OccasionWithPaymentResponseDto instance,
) => <String, dynamic>{
  'occasion': instance.occasion.toJson(),
  'payment': instance.payment.toJson(),
};
