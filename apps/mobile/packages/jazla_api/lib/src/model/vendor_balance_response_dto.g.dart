// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_balance_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorBalanceResponseDto _$VendorBalanceResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorBalanceResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'vendorId',
      'vendorName',
      'salesHalalas',
      'commissionHalalas',
      'balanceHalalas',
      'status',
    ],
  );
  final val = VendorBalanceResponseDto(
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    vendorName: $checkedConvert(
      'vendorName',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    salesHalalas: $checkedConvert('salesHalalas', (v) => (v as num).toInt()),
    commissionHalalas: $checkedConvert(
      'commissionHalalas',
      (v) => (v as num).toInt(),
    ),
    balanceHalalas: $checkedConvert(
      'balanceHalalas',
      (v) => (v as num).toInt(),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$VendorBalanceResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: VendorBalanceResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorBalanceResponseDtoToJson(
  VendorBalanceResponseDto instance,
) => <String, dynamic>{
  'vendorId': instance.vendorId,
  'vendorName': instance.vendorName.toJson(),
  'salesHalalas': instance.salesHalalas,
  'commissionHalalas': instance.commissionHalalas,
  'balanceHalalas': instance.balanceHalalas,
  'status': _$VendorBalanceResponseDtoStatusEnumEnumMap[instance.status]!,
};

const _$VendorBalanceResponseDtoStatusEnumEnumMap = {
  VendorBalanceResponseDtoStatusEnum.ready: 'ready',
  VendorBalanceResponseDtoStatusEnum.onHold: 'on_hold',
  VendorBalanceResponseDtoStatusEnum.nothingDue: 'nothing_due',
  VendorBalanceResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
