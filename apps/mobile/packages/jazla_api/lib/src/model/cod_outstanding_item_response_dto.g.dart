// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cod_outstanding_item_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CodOutstandingItemResponseDto _$CodOutstandingItemResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CodOutstandingItemResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'shipmentId',
      'orderId',
      'provider',
      'amountHalalas',
      'settlementId',
    ],
  );
  final val = CodOutstandingItemResponseDto(
    shipmentId: $checkedConvert('shipmentId', (v) => v as String),
    orderId: $checkedConvert('orderId', (v) => v as String),
    provider: $checkedConvert('provider', (v) => v as String),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    settlementId: $checkedConvert('settlementId', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CodOutstandingItemResponseDtoToJson(
  CodOutstandingItemResponseDto instance,
) => <String, dynamic>{
  'shipmentId': instance.shipmentId,
  'orderId': instance.orderId,
  'provider': instance.provider,
  'amountHalalas': instance.amountHalalas,
  'settlementId': instance.settlementId,
};
