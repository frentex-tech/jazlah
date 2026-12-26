// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'user_block_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UserBlockPageResponseDto _$UserBlockPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UserBlockPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = UserBlockPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => UserBlockResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$UserBlockPageResponseDtoToJson(
  UserBlockPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
