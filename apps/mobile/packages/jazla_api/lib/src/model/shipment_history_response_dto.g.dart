// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'shipment_history_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ShipmentHistoryResponseDto _$ShipmentHistoryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ShipmentHistoryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['fromStatus', 'toStatus', 'actorId', 'createdAt'],
  );
  final val = ShipmentHistoryResponseDto(
    fromStatus: $checkedConvert(
      'fromStatus',
      (v) => $enumDecodeNullable(
        _$ShipmentStatusEnumMap,
        v,
        unknownValue: ShipmentStatus.unknownDefaultOpenApi,
      ),
    ),
    toStatus: $checkedConvert(
      'toStatus',
      (v) => $enumDecode(
        _$ShipmentStatusEnumMap,
        v,
        unknownValue: ShipmentStatus.unknownDefaultOpenApi,
      ),
    ),
    actorId: $checkedConvert('actorId', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$ShipmentHistoryResponseDtoToJson(
  ShipmentHistoryResponseDto instance,
) => <String, dynamic>{
  'fromStatus': _$ShipmentStatusEnumMap[instance.fromStatus],
  'toStatus': _$ShipmentStatusEnumMap[instance.toStatus]!,
  'actorId': instance.actorId,
  'createdAt': instance.createdAt.toIso8601String(),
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
