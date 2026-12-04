// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cod_settlement_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CodSettlementResponseDto _$CodSettlementResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CodSettlementResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'provider',
      'reference',
      'period',
      'totalHalalas',
      'status',
      'settledAt',
      'createdAt',
      'shipmentIds',
    ],
  );
  final val = CodSettlementResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    provider: $checkedConvert('provider', (v) => v as String),
    reference: $checkedConvert('reference', (v) => v as String),
    period: $checkedConvert('period', (v) => v as String),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$CodSettlementResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: CodSettlementResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    settledAt: $checkedConvert(
      'settledAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    shipmentIds: $checkedConvert(
      'shipmentIds',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CodSettlementResponseDtoToJson(
  CodSettlementResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'provider': instance.provider,
  'reference': instance.reference,
  'period': instance.period,
  'totalHalalas': instance.totalHalalas,
  'status': _$CodSettlementResponseDtoStatusEnumEnumMap[instance.status]!,
  'settledAt': instance.settledAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
  'shipmentIds': instance.shipmentIds,
};

const _$CodSettlementResponseDtoStatusEnumEnumMap = {
  CodSettlementResponseDtoStatusEnum.pending: 'pending',
  CodSettlementResponseDtoStatusEnum.settled: 'settled',
  CodSettlementResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
