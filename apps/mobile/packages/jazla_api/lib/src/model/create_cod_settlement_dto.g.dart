// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_cod_settlement_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateCodSettlementDto _$CreateCodSettlementDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateCodSettlementDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['provider', 'reference', 'period', 'shipmentIds'],
  );
  final val = CreateCodSettlementDto(
    provider: $checkedConvert('provider', (v) => v as String),
    reference: $checkedConvert('reference', (v) => v as String),
    period: $checkedConvert('period', (v) => v as String),
    shipmentIds: $checkedConvert(
      'shipmentIds',
      (v) => (v as List<dynamic>).map((e) => e as String).toSet(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CreateCodSettlementDtoToJson(
  CreateCodSettlementDto instance,
) => <String, dynamic>{
  'provider': instance.provider,
  'reference': instance.reference,
  'period': instance.period,
  'shipmentIds': instance.shipmentIds.toList(),
};
