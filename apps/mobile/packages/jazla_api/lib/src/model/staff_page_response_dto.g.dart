// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'staff_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StaffPageResponseDto _$StaffPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StaffPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = StaffPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => StaffResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$StaffPageResponseDtoToJson(
  StaffPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
