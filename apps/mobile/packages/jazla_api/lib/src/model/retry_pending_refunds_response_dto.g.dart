// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'retry_pending_refunds_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RetryPendingRefundsResponseDto _$RetryPendingRefundsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RetryPendingRefundsResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['processed']);
  final val = RetryPendingRefundsResponseDto(
    processed: $checkedConvert('processed', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$RetryPendingRefundsResponseDtoToJson(
  RetryPendingRefundsResponseDto instance,
) => <String, dynamic>{'processed': instance.processed};
