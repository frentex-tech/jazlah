// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancel_order_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancelOrderDto _$CancelOrderDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CancelOrderDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['reason', 'refundTo']);
      final val = CancelOrderDto(
        reason: $checkedConvert(
          'reason',
          (v) => $enumDecode(
            _$CancelOrderDtoReasonEnumEnumMap,
            v,
            unknownValue: CancelOrderDtoReasonEnum.unknownDefaultOpenApi,
          ),
        ),
        note: $checkedConvert('note', (v) => v as String?),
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
      'reason': _$CancelOrderDtoReasonEnumEnumMap[instance.reason]!,
      'note': ?instance.note,
      'refundTo': _$CancelOrderDtoRefundToEnumEnumMap[instance.refundTo]!,
    };

const _$CancelOrderDtoReasonEnumEnumMap = {
  CancelOrderDtoReasonEnum.changedMind: 'changed_mind',
  CancelOrderDtoReasonEnum.changeAddressOrTime: 'change_address_or_time',
  CancelOrderDtoReasonEnum.betterPrice: 'better_price',
  CancelOrderDtoReasonEnum.preparationDelay: 'preparation_delay',
  CancelOrderDtoReasonEnum.other: 'other',
  CancelOrderDtoReasonEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CancelOrderDtoRefundToEnumEnumMap = {
  CancelOrderDtoRefundToEnum.card: 'card',
  CancelOrderDtoRefundToEnum.wallet: 'wallet',
  CancelOrderDtoRefundToEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
