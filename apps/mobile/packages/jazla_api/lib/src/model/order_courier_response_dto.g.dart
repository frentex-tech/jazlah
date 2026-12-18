// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_courier_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrderCourierResponseDto _$OrderCourierResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OrderCourierResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['name', 'phone']);
  final val = OrderCourierResponseDto(
    name: $checkedConvert('name', (v) => v as String),
    phone: $checkedConvert('phone', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$OrderCourierResponseDtoToJson(
  OrderCourierResponseDto instance,
) => <String, dynamic>{'name': instance.name, 'phone': instance.phone};
