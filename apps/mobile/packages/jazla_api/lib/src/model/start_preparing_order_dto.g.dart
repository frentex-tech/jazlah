// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'start_preparing_order_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StartPreparingOrderDto _$StartPreparingOrderDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StartPreparingOrderDto', json, ($checkedConvert) {
  final val = StartPreparingOrderDto(
    slaughteredAt: $checkedConvert(
      'slaughteredAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$StartPreparingOrderDtoToJson(
  StartPreparingOrderDto instance,
) => <String, dynamic>{
  'slaughteredAt': ?instance.slaughteredAt?.toIso8601String(),
};
