// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'complaint_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ComplaintPageResponseDto _$ComplaintPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ComplaintPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = ComplaintPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => ComplaintResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ComplaintPageResponseDtoToJson(
  ComplaintPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
