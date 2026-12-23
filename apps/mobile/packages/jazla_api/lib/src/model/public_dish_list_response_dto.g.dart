// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_dish_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicDishListResponseDto _$PublicDishListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicDishListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = PublicDishListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => PublicDishResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicDishListResponseDtoToJson(
  PublicDishListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
