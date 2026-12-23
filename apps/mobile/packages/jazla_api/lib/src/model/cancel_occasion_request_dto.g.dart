// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancel_occasion_request_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancelOccasionRequestDto _$CancelOccasionRequestDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CancelOccasionRequestDto', json, ($checkedConvert) {
  final val = CancelOccasionRequestDto(
    reason: $checkedConvert('reason', (v) => v as String?),
    refundTo: $checkedConvert(
      'refundTo',
      (v) => $enumDecodeNullable(
        _$OccasionRefundToEnumMap,
        v,
        unknownValue: OccasionRefundTo.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$CancelOccasionRequestDtoToJson(
  CancelOccasionRequestDto instance,
) => <String, dynamic>{
  'reason': ?instance.reason,
  'refundTo': ?_$OccasionRefundToEnumMap[instance.refundTo],
};

const _$OccasionRefundToEnumMap = {
  OccasionRefundTo.card: 'card',
  OccasionRefundTo.wallet: 'wallet',
  OccasionRefundTo.unknownDefaultOpenApi: 'unknown_default_open_api',
};
