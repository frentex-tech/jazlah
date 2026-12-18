// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'role_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RolePageResponseDto _$RolePageResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RolePageResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
      final val = RolePageResponseDto(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => RoleResponseDto.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$RolePageResponseDtoToJson(
  RolePageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
