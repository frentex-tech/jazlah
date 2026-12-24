// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_job_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenJobListResponseDto _$KitchenJobListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenJobListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'counts']);
  final val = KitchenJobListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => KitchenJobResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    counts: $checkedConvert(
      'counts',
      (v) => KitchenJobCountsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$KitchenJobListResponseDtoToJson(
  KitchenJobListResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'counts': instance.counts.toJson(),
};
