// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'points_transaction_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PointsTransactionResponseDto _$PointsTransactionResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PointsTransactionResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'type',
      'points',
      'balanceAfterPoints',
      'orderId',
      'orderNumber',
      'orderAmountHalalas',
      'note',
      'expiresAt',
      'createdAt',
    ],
  );
  final val = PointsTransactionResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    type: $checkedConvert(
      'type',
      (v) => $enumDecode(
        _$PointsTransactionTypeEnumMap,
        v,
        unknownValue: PointsTransactionType.unknownDefaultOpenApi,
      ),
    ),
    points: $checkedConvert('points', (v) => (v as num).toInt()),
    balanceAfterPoints: $checkedConvert(
      'balanceAfterPoints',
      (v) => (v as num).toInt(),
    ),
    orderId: $checkedConvert('orderId', (v) => v as String?),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String?),
    orderAmountHalalas: $checkedConvert(
      'orderAmountHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    note: $checkedConvert('note', (v) => v as String?),
    expiresAt: $checkedConvert(
      'expiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$PointsTransactionResponseDtoToJson(
  PointsTransactionResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': _$PointsTransactionTypeEnumMap[instance.type]!,
  'points': instance.points,
  'balanceAfterPoints': instance.balanceAfterPoints,
  'orderId': instance.orderId,
  'orderNumber': instance.orderNumber,
  'orderAmountHalalas': instance.orderAmountHalalas,
  'note': instance.note,
  'expiresAt': instance.expiresAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$PointsTransactionTypeEnumMap = {
  PointsTransactionType.earn: 'earn',
  PointsTransactionType.bonus: 'bonus',
  PointsTransactionType.redeem: 'redeem',
  PointsTransactionType.expire: 'expire',
  PointsTransactionType.reversal: 'reversal',
  PointsTransactionType.adminCredit: 'admin_credit',
  PointsTransactionType.adminDebit: 'admin_debit',
  PointsTransactionType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
