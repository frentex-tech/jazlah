// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_user_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenUserListResponseDto _$KitchenUserListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenUserListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = KitchenUserListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => KitchenUserResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$KitchenUserListResponseDtoToJson(
  KitchenUserListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
