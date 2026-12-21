// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'shipment_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ShipmentResponseDto _$ShipmentResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ShipmentResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'orderId',
      'orderNumber',
      'deliveryDate',
      'window',
      'vendorId',
      'provider',
      'externalId',
      'status',
      'active',
      'courierName',
      'courierPhone',
      'trackingUrl',
      'codAmountHalalas',
      'attempts',
      'createdAt',
      'history',
    ],
  );
  final val = ShipmentResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    orderId: $checkedConvert('orderId', (v) => v as String),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String),
    deliveryDate: $checkedConvert(
      'deliveryDate',
      (v) => DateTime.parse(v as String),
    ),
    window: $checkedConvert(
      'window',
      (v) =>
          v == null ? null : TimeWindowDto.fromJson(v as Map<String, dynamic>),
    ),
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    provider: $checkedConvert('provider', (v) => v as String),
    externalId: $checkedConvert('externalId', (v) => v as String?),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$ShipmentStatusEnumMap,
        v,
        unknownValue: ShipmentStatus.unknownDefaultOpenApi,
      ),
    ),
    active: $checkedConvert('active', (v) => v as bool),
    courierName: $checkedConvert('courierName', (v) => v as String?),
    courierPhone: $checkedConvert('courierPhone', (v) => v as String?),
    trackingUrl: $checkedConvert('trackingUrl', (v) => v as String?),
    codAmountHalalas: $checkedConvert(
      'codAmountHalalas',
      (v) => (v as num).toInt(),
    ),
    attempts: $checkedConvert('attempts', (v) => (v as num).toInt()),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    history: $checkedConvert(
      'history',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                ShipmentHistoryResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ShipmentResponseDtoToJson(
  ShipmentResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'orderId': instance.orderId,
  'orderNumber': instance.orderNumber,
  'deliveryDate': instance.deliveryDate.toIso8601String(),
  'window': instance.window?.toJson(),
  'vendorId': instance.vendorId,
  'provider': instance.provider,
  'externalId': instance.externalId,
  'status': _$ShipmentStatusEnumMap[instance.status]!,
  'active': instance.active,
  'courierName': instance.courierName,
  'courierPhone': instance.courierPhone,
  'trackingUrl': instance.trackingUrl,
  'codAmountHalalas': instance.codAmountHalalas,
  'attempts': instance.attempts,
  'createdAt': instance.createdAt.toIso8601String(),
  'history': instance.history.map((e) => e.toJson()).toList(),
};

const _$ShipmentStatusEnumMap = {
  ShipmentStatus.created: 'created',
  ShipmentStatus.assigned: 'assigned',
  ShipmentStatus.pickedUp: 'picked_up',
  ShipmentStatus.inTransit: 'in_transit',
  ShipmentStatus.delivered: 'delivered',
  ShipmentStatus.failed: 'failed',
  ShipmentStatus.cancelled: 'cancelled',
  ShipmentStatus.returned: 'returned',
  ShipmentStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
