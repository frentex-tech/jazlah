// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_vendor_adjustment_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateVendorAdjustmentDto _$CreateVendorAdjustmentDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateVendorAdjustmentDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['type', 'amountHalalas', 'reason']);
  final val = CreateVendorAdjustmentDto(
    type: $checkedConvert(
      'type',
      (v) => $enumDecode(
        _$CreateVendorAdjustmentDtoTypeEnumEnumMap,
        v,
        unknownValue: CreateVendorAdjustmentDtoTypeEnum.unknownDefaultOpenApi,
      ),
    ),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    reason: $checkedConvert('reason', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$CreateVendorAdjustmentDtoToJson(
  CreateVendorAdjustmentDto instance,
) => <String, dynamic>{
  'type': _$CreateVendorAdjustmentDtoTypeEnumEnumMap[instance.type]!,
  'amountHalalas': instance.amountHalalas,
  'reason': instance.reason,
};

const _$CreateVendorAdjustmentDtoTypeEnumEnumMap = {
  CreateVendorAdjustmentDtoTypeEnum.credit: 'credit',
  CreateVendorAdjustmentDtoTypeEnum.debit: 'debit',
  CreateVendorAdjustmentDtoTypeEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
