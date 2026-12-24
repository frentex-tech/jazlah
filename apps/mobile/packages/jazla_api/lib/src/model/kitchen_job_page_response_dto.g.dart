// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_job_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenJobPageResponseDto _$KitchenJobPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenJobPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = KitchenJobPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => KitchenJobResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$KitchenJobPageResponseDtoToJson(
  KitchenJobPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
