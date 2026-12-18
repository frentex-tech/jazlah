// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_contribution_with_payment_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharityContributionWithPaymentResponseDto
_$CharityContributionWithPaymentResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharityContributionWithPaymentResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['contribution', 'payment']);
  final val = CharityContributionWithPaymentResponseDto(
    contribution: $checkedConvert(
      'contribution',
      (v) => CharityContributionResponseDto.fromJson(v as Map<String, dynamic>),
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

Map<String, dynamic> _$CharityContributionWithPaymentResponseDtoToJson(
  CharityContributionWithPaymentResponseDto instance,
) => <String, dynamic>{
  'contribution': instance.contribution.toJson(),
  'payment': instance.payment?.toJson(),
};
