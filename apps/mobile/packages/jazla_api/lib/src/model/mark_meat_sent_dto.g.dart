// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mark_meat_sent_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MarkMeatSentDto _$MarkMeatSentDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('MarkMeatSentDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['courierName', 'courierPhone']);
      final val = MarkMeatSentDto(
        courierName: $checkedConvert('courierName', (v) => v as String),
        courierPhone: $checkedConvert('courierPhone', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$MarkMeatSentDtoToJson(MarkMeatSentDto instance) =>
    <String, dynamic>{
      'courierName': instance.courierName,
      'courierPhone': instance.courierPhone,
    };
