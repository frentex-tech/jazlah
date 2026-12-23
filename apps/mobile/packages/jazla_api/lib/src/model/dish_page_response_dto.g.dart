// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'dish_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DishPageResponseDto _$DishPageResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DishPageResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
      final val = DishPageResponseDto(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => DishResponseDto.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$DishPageResponseDtoToJson(
  DishPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
