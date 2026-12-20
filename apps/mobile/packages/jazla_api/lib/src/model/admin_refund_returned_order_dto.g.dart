// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_refund_returned_order_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminRefundReturnedOrderDto _$AdminRefundReturnedOrderDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminRefundReturnedOrderDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['reason', 'refundTo']);
  final val = AdminRefundReturnedOrderDto(
    reason: $checkedConvert('reason', (v) => v as String),
    refundTo: $checkedConvert(
      'refundTo',
      (v) => $enumDecode(
        _$AdminRefundReturnedOrderDtoRefundToEnumEnumMap,
        v,
        unknownValue:
            AdminRefundReturnedOrderDtoRefundToEnum.unknownDefaultOpenApi,
      ),
    ),
    refundHalalas: $checkedConvert(
      'refundHalalas',
      (v) => (v as num?)?.toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminRefundReturnedOrderDtoToJson(
  AdminRefundReturnedOrderDto instance,
) => <String, dynamic>{
  'reason': instance.reason,
  'refundTo':
      _$AdminRefundReturnedOrderDtoRefundToEnumEnumMap[instance.refundTo]!,
  'refundHalalas': ?instance.refundHalalas,
};

const _$AdminRefundReturnedOrderDtoRefundToEnumEnumMap = {
  AdminRefundReturnedOrderDtoRefundToEnum.card: 'card',
  AdminRefundReturnedOrderDtoRefundToEnum.wallet: 'wallet',
  AdminRefundReturnedOrderDtoRefundToEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
