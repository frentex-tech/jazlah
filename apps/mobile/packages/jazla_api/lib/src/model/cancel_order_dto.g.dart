// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancel_order_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancelOrderDto _$CancelOrderDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CancelOrderDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['reason', 'refundTo']);
      final val = CancelOrderDto(
        reason: $checkedConvert('reason', (v) => v as String),
        refundTo: $checkedConvert(
          'refundTo',
          (v) => $enumDecode(
            _$CancelOrderDtoRefundToEnumEnumMap,
            v,
            unknownValue: CancelOrderDtoRefundToEnum.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CancelOrderDtoToJson(CancelOrderDto instance) =>
    <String, dynamic>{
      'reason': instance.reason,
      'refundTo': _$CancelOrderDtoRefundToEnumEnumMap[instance.refundTo]!,
    };

const _$CancelOrderDtoRefundToEnumEnumMap = {
  CancelOrderDtoRefundToEnum.card: 'card',
  CancelOrderDtoRefundToEnum.wallet: 'wallet',
  CancelOrderDtoRefundToEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
