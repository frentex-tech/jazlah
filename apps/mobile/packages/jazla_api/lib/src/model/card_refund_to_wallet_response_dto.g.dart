// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'card_refund_to_wallet_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CardRefundToWalletResponseDto _$CardRefundToWalletResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CardRefundToWalletResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['refundId', 'amountHalalas']);
  final val = CardRefundToWalletResponseDto(
    refundId: $checkedConvert('refundId', (v) => v as String),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$CardRefundToWalletResponseDtoToJson(
  CardRefundToWalletResponseDto instance,
) => <String, dynamic>{
  'refundId': instance.refundId,
  'amountHalalas': instance.amountHalalas,
};
