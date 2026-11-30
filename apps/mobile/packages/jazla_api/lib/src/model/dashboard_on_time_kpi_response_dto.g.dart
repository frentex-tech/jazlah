// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_on_time_kpi_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DashboardOnTimeKpiResponseDto _$DashboardOnTimeKpiResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DashboardOnTimeKpiResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['todayPercent', 'yesterdayPercent', 'changePoints'],
  );
  final val = DashboardOnTimeKpiResponseDto(
    todayPercent: $checkedConvert('todayPercent', (v) => v as num?),
    yesterdayPercent: $checkedConvert('yesterdayPercent', (v) => v as num?),
    changePoints: $checkedConvert('changePoints', (v) => v as num?),
  );
  return val;
});

Map<String, dynamic> _$DashboardOnTimeKpiResponseDtoToJson(
  DashboardOnTimeKpiResponseDto instance,
) => <String, dynamic>{
  'todayPercent': instance.todayPercent,
  'yesterdayPercent': instance.yesterdayPercent,
  'changePoints': instance.changePoints,
};
