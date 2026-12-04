// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'change_shipment_status_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ChangeShipmentStatusDto _$ChangeShipmentStatusDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ChangeShipmentStatusDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['status']);
  final val = ChangeShipmentStatusDto(
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$ShipmentStatusEnumMap,
        v,
        unknownValue: ShipmentStatus.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$ChangeShipmentStatusDtoToJson(
  ChangeShipmentStatusDto instance,
) => <String, dynamic>{'status': _$ShipmentStatusEnumMap[instance.status]!};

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
