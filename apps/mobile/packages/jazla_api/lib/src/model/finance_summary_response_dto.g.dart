// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'finance_summary_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FinanceSummaryResponseDto _$FinanceSummaryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FinanceSummaryResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'salesHalalas',
      'commissionHalalas',
      'previousSalesHalalas',
      'previousCommissionHalalas',
      'vendorDuesHalalas',
      'onHoldHalalas',
    ],
  );
  final val = FinanceSummaryResponseDto(
    salesHalalas: $checkedConvert('salesHalalas', (v) => (v as num).toInt()),
    commissionHalalas: $checkedConvert(
      'commissionHalalas',
      (v) => (v as num).toInt(),
    ),
    previousSalesHalalas: $checkedConvert(
      'previousSalesHalalas',
      (v) => (v as num).toInt(),
    ),
    previousCommissionHalalas: $checkedConvert(
      'previousCommissionHalalas',
      (v) => (v as num).toInt(),
    ),
    vendorDuesHalalas: $checkedConvert(
      'vendorDuesHalalas',
      (v) => (v as num).toInt(),
    ),
    onHoldHalalas: $checkedConvert('onHoldHalalas', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$FinanceSummaryResponseDtoToJson(
  FinanceSummaryResponseDto instance,
) => <String, dynamic>{
  'salesHalalas': instance.salesHalalas,
  'commissionHalalas': instance.commissionHalalas,
  'previousSalesHalalas': instance.previousSalesHalalas,
  'previousCommissionHalalas': instance.previousCommissionHalalas,
  'vendorDuesHalalas': instance.vendorDuesHalalas,
  'onHoldHalalas': instance.onHoldHalalas,
};
