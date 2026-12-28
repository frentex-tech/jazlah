// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'stuck_refund_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StuckRefundResponseDto _$StuckRefundResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StuckRefundResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'orderId',
      'userId',
      'amountHalalas',
      'status',
      'overdue',
      'reason',
      'createdAt',
    ],
  );
  final val = StuckRefundResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    orderId: $checkedConvert('orderId', (v) => v as String),
    userId: $checkedConvert('userId', (v) => v as String),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$StuckRefundResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: StuckRefundResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    overdue: $checkedConvert('overdue', (v) => v as bool),
    reason: $checkedConvert('reason', (v) => v as String),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$StuckRefundResponseDtoToJson(
  StuckRefundResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'orderId': instance.orderId,
  'userId': instance.userId,
  'amountHalalas': instance.amountHalalas,
  'status': _$StuckRefundResponseDtoStatusEnumEnumMap[instance.status]!,
  'overdue': instance.overdue,
  'reason': instance.reason,
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$StuckRefundResponseDtoStatusEnumEnumMap = {
  StuckRefundResponseDtoStatusEnum.pending: 'pending',
  StuckRefundResponseDtoStatusEnum.failed: 'failed',
  StuckRefundResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
