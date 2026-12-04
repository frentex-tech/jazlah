// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'shipment_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ShipmentPageResponseDto _$ShipmentPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ShipmentPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = ShipmentPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => ShipmentResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ShipmentPageResponseDtoToJson(
  ShipmentPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
