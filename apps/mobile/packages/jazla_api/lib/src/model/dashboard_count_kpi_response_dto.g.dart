// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_count_kpi_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DashboardCountKpiResponseDto _$DashboardCountKpiResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DashboardCountKpiResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['today', 'yesterday', 'changePercent']);
  final val = DashboardCountKpiResponseDto(
    today: $checkedConvert('today', (v) => (v as num).toInt()),
    yesterday: $checkedConvert('yesterday', (v) => (v as num).toInt()),
    changePercent: $checkedConvert('changePercent', (v) => v as num?),
  );
  return val;
});

Map<String, dynamic> _$DashboardCountKpiResponseDtoToJson(
  DashboardCountKpiResponseDto instance,
) => <String, dynamic>{
  'today': instance.today,
  'yesterday': instance.yesterday,
  'changePercent': instance.changePercent,
};
