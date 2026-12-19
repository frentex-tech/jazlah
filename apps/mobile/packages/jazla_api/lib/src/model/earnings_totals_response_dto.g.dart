// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'earnings_totals_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

EarningsTotalsResponseDto _$EarningsTotalsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('EarningsTotalsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'salesHalalas',
      'commissionHalalas',
      'netHalalas',
      'completedOrders',
    ],
  );
  final val = EarningsTotalsResponseDto(
    salesHalalas: $checkedConvert('salesHalalas', (v) => (v as num).toInt()),
    commissionHalalas: $checkedConvert(
      'commissionHalalas',
      (v) => (v as num).toInt(),
    ),
    netHalalas: $checkedConvert('netHalalas', (v) => (v as num).toInt()),
    completedOrders: $checkedConvert(
      'completedOrders',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$EarningsTotalsResponseDtoToJson(
  EarningsTotalsResponseDto instance,
) => <String, dynamic>{
  'salesHalalas': instance.salesHalalas,
  'commissionHalalas': instance.commissionHalalas,
  'netHalalas': instance.netHalalas,
  'completedOrders': instance.completedOrders,
};
