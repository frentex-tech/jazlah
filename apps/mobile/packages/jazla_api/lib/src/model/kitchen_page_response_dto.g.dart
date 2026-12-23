// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenPageResponseDto _$KitchenPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = KitchenPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => KitchenResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$KitchenPageResponseDtoToJson(
  KitchenPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
