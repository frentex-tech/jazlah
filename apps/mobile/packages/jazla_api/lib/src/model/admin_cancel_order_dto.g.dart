// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_cancel_order_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCancelOrderDto _$AdminCancelOrderDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminCancelOrderDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['reason', 'refundTo']);
      final val = AdminCancelOrderDto(
        reason: $checkedConvert('reason', (v) => v as String),
        refundTo: $checkedConvert(
          'refundTo',
          (v) => $enumDecode(
            _$AdminCancelOrderDtoRefundToEnumEnumMap,
            v,
            unknownValue: AdminCancelOrderDtoRefundToEnum.unknownDefaultOpenApi,
          ),
        ),
        refundHalalas: $checkedConvert(
          'refundHalalas',
          (v) => (v as num?)?.toInt(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$AdminCancelOrderDtoToJson(
  AdminCancelOrderDto instance,
) => <String, dynamic>{
  'reason': instance.reason,
  'refundTo': _$AdminCancelOrderDtoRefundToEnumEnumMap[instance.refundTo]!,
  'refundHalalas': ?instance.refundHalalas,
};

const _$AdminCancelOrderDtoRefundToEnumEnumMap = {
  AdminCancelOrderDtoRefundToEnum.card: 'card',
  AdminCancelOrderDtoRefundToEnum.wallet: 'wallet',
  AdminCancelOrderDtoRefundToEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
