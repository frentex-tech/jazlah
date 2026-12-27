// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'waiting_orders_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

WaitingOrdersResponseDto _$WaitingOrdersResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('WaitingOrdersResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['count', 'firstDate']);
  final val = WaitingOrdersResponseDto(
    count: $checkedConvert('count', (v) => v as num),
    firstDate: $checkedConvert(
      'firstDate',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$WaitingOrdersResponseDtoToJson(
  WaitingOrdersResponseDto instance,
) => <String, dynamic>{
  'count': instance.count,
  'firstDate': instance.firstDate?.toIso8601String(),
};
