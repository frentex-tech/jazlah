// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dashboard_status_split_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DashboardStatusSplitResponseDto _$DashboardStatusSplitResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('DashboardStatusSplitResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['delivered', 'preparing', 'onTheWay', 'cancelled'],
  );
  final val = DashboardStatusSplitResponseDto(
    delivered: $checkedConvert('delivered', (v) => (v as num).toInt()),
    preparing: $checkedConvert('preparing', (v) => (v as num).toInt()),
    onTheWay: $checkedConvert('onTheWay', (v) => (v as num).toInt()),
    cancelled: $checkedConvert('cancelled', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$DashboardStatusSplitResponseDtoToJson(
  DashboardStatusSplitResponseDto instance,
) => <String, dynamic>{
  'delivered': instance.delivered,
  'preparing': instance.preparing,
  'onTheWay': instance.onTheWay,
  'cancelled': instance.cancelled,
};
