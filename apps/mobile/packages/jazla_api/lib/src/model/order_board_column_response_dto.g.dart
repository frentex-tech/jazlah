// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_board_column_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderBoardColumnResponseDto _$OrderBoardColumnResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OrderBoardColumnResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['status', 'orders']);
  final val = OrderBoardColumnResponseDto(
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$OrderBoardColumnResponseDtoStatusEnumEnumMap,
        v,
        unknownValue:
            OrderBoardColumnResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    orders: $checkedConvert(
      'orders',
      (v) => (v as List<dynamic>)
          .map(
            (e) => OrderSummaryResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$OrderBoardColumnResponseDtoToJson(
  OrderBoardColumnResponseDto instance,
) => <String, dynamic>{
  'status': _$OrderBoardColumnResponseDtoStatusEnumEnumMap[instance.status]!,
  'orders': instance.orders.map((e) => e.toJson()).toList(),
};

const _$OrderBoardColumnResponseDtoStatusEnumEnumMap = {
  OrderBoardColumnResponseDtoStatusEnum.pendingPayment: 'pending_payment',
  OrderBoardColumnResponseDtoStatusEnum.new_: 'new',
  OrderBoardColumnResponseDtoStatusEnum.confirmed: 'confirmed',
  OrderBoardColumnResponseDtoStatusEnum.preparing: 'preparing',
  OrderBoardColumnResponseDtoStatusEnum.ready: 'ready',
  OrderBoardColumnResponseDtoStatusEnum.pickedUp: 'picked_up',
  OrderBoardColumnResponseDtoStatusEnum.outForDelivery: 'out_for_delivery',
  OrderBoardColumnResponseDtoStatusEnum.delivered: 'delivered',
  OrderBoardColumnResponseDtoStatusEnum.collected: 'collected',
  OrderBoardColumnResponseDtoStatusEnum.cancelled: 'cancelled',
  OrderBoardColumnResponseDtoStatusEnum.deliveryFailed: 'delivery_failed',
  OrderBoardColumnResponseDtoStatusEnum.returned: 'returned',
  OrderBoardColumnResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
