// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'retry_pending_refunds_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RetryPendingRefundsResponseDto _$RetryPendingRefundsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RetryPendingRefundsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['sent', 'failed']);
  final val = RetryPendingRefundsResponseDto(
    sent: $checkedConvert('sent', (v) => (v as num).toInt()),
    failed: $checkedConvert('failed', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$RetryPendingRefundsResponseDtoToJson(
  RetryPendingRefundsResponseDto instance,
) => <String, dynamic>{'sent': instance.sent, 'failed': instance.failed};
