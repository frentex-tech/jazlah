// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'assign_shipment_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AssignShipmentDto _$AssignShipmentDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AssignShipmentDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['courierName', 'courierPhone']);
      final val = AssignShipmentDto(
        courierName: $checkedConvert('courierName', (v) => v as String),
        courierPhone: $checkedConvert('courierPhone', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$AssignShipmentDtoToJson(AssignShipmentDto instance) =>
    <String, dynamic>{
      'courierName': instance.courierName,
      'courierPhone': instance.courierPhone,
    };
