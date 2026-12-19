// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ledger_entry_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LedgerEntryResponseDto _$LedgerEntryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('LedgerEntryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'kind',
      'orderId',
      'orderNumber',
      'reference',
      'salesHalalas',
      'commissionHalalas',
      'netHalalas',
      'balanceAfterHalalas',
      'settled',
      'createdAt',
    ],
  );
  final val = LedgerEntryResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    kind: $checkedConvert(
      'kind',
      (v) => $enumDecode(
        _$LedgerEntryResponseDtoKindEnumEnumMap,
        v,
        unknownValue: LedgerEntryResponseDtoKindEnum.unknownDefaultOpenApi,
      ),
    ),
    orderId: $checkedConvert('orderId', (v) => v as String?),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String?),
    reference: $checkedConvert('reference', (v) => v as String?),
    salesHalalas: $checkedConvert('salesHalalas', (v) => (v as num).toInt()),
    commissionHalalas: $checkedConvert(
      'commissionHalalas',
      (v) => (v as num).toInt(),
    ),
    netHalalas: $checkedConvert('netHalalas', (v) => (v as num).toInt()),
    balanceAfterHalalas: $checkedConvert(
      'balanceAfterHalalas',
      (v) => (v as num).toInt(),
    ),
    settled: $checkedConvert('settled', (v) => v as bool),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$LedgerEntryResponseDtoToJson(
  LedgerEntryResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'kind': _$LedgerEntryResponseDtoKindEnumEnumMap[instance.kind]!,
  'orderId': instance.orderId,
  'orderNumber': instance.orderNumber,
  'reference': instance.reference,
  'salesHalalas': instance.salesHalalas,
  'commissionHalalas': instance.commissionHalalas,
  'netHalalas': instance.netHalalas,
  'balanceAfterHalalas': instance.balanceAfterHalalas,
  'settled': instance.settled,
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$LedgerEntryResponseDtoKindEnumEnumMap = {
  LedgerEntryResponseDtoKindEnum.sale: 'sale',
  LedgerEntryResponseDtoKindEnum.refund: 'refund',
  LedgerEntryResponseDtoKindEnum.payout: 'payout',
  LedgerEntryResponseDtoKindEnum.adjustment: 'adjustment',
  LedgerEntryResponseDtoKindEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
