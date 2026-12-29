// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reserved_animal_order_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReservedAnimalOrderResponseDto _$ReservedAnimalOrderResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReservedAnimalOrderResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'status',
      'fulfilmentDate',
      'expiresAt',
    ],
  );
  final val = ReservedAnimalOrderResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$OrderStatusEnumMap,
        v,
        unknownValue: OrderStatus.unknownDefaultOpenApi,
      ),
    ),
    fulfilmentDate: $checkedConvert('fulfilmentDate', (v) => v as String),
    expiresAt: $checkedConvert(
      'expiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$ReservedAnimalOrderResponseDtoToJson(
  ReservedAnimalOrderResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$OrderStatusEnumMap[instance.status]!,
  'fulfilmentDate': instance.fulfilmentDate,
  'expiresAt': instance.expiresAt?.toIso8601String(),
};

const _$OrderStatusEnumMap = {
  OrderStatus.pendingPayment: 'pending_payment',
  OrderStatus.new_: 'new',
  OrderStatus.confirmed: 'confirmed',
  OrderStatus.preparing: 'preparing',
  OrderStatus.ready: 'ready',
  OrderStatus.pickedUp: 'picked_up',
  OrderStatus.outForDelivery: 'out_for_delivery',
  OrderStatus.delivered: 'delivered',
  OrderStatus.collected: 'collected',
  OrderStatus.cancelled: 'cancelled',
  OrderStatus.deliveryFailed: 'delivery_failed',
  OrderStatus.returned: 'returned',
  OrderStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
