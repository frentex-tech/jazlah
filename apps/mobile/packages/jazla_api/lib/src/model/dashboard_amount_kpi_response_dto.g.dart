// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_amount_kpi_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DashboardAmountKpiResponseDto _$DashboardAmountKpiResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DashboardAmountKpiResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['todayHalalas', 'yesterdayHalalas', 'changePercent'],
  );
  final val = DashboardAmountKpiResponseDto(
    todayHalalas: $checkedConvert('todayHalalas', (v) => (v as num?)?.toInt()),
    yesterdayHalalas: $checkedConvert(
      'yesterdayHalalas',
      (v) => (v as num?)?.toInt(),
    ),
    changePercent: $checkedConvert('changePercent', (v) => v as num?),
  );
  return val;
});

Map<String, dynamic> _$DashboardAmountKpiResponseDtoToJson(
  DashboardAmountKpiResponseDto instance,
) => <String, dynamic>{
  'todayHalalas': instance.todayHalalas,
  'yesterdayHalalas': instance.yesterdayHalalas,
  'changePercent': instance.changePercent,
};
