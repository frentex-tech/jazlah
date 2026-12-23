// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_zone_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenZoneResponseDto _$KitchenZoneResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenZoneResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name']);
  final val = KitchenZoneResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$KitchenZoneResponseDtoToJson(
  KitchenZoneResponseDto instance,
) => <String, dynamic>{'id': instance.id, 'name': instance.name.toJson()};
