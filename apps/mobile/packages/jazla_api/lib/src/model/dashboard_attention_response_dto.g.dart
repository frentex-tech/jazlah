// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_attention_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DashboardAttentionResponseDto _$DashboardAttentionResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DashboardAttentionResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'openComplaints',
      'lateShipments',
      'payoutsAwaitingApproval',
    ],
  );
  final val = DashboardAttentionResponseDto(
    openComplaints: $checkedConvert(
      'openComplaints',
      (v) => (v as num?)?.toInt(),
    ),
    lateShipments: $checkedConvert('lateShipments', (v) => (v as num).toInt()),
    payoutsAwaitingApproval: $checkedConvert(
      'payoutsAwaitingApproval',
      (v) => (v as num?)?.toInt(),
    ),
    cookingJobsWithoutKitchen: $checkedConvert(
      'cookingJobsWithoutKitchen',
      (v) => (v as num?)?.toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$DashboardAttentionResponseDtoToJson(
  DashboardAttentionResponseDto instance,
) => <String, dynamic>{
  'openComplaints': instance.openComplaints,
  'lateShipments': instance.lateShipments,
  'payoutsAwaitingApproval': instance.payoutsAwaitingApproval,
  'cookingJobsWithoutKitchen': ?instance.cookingJobsWithoutKitchen,
};
