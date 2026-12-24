// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_cooking_job_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCookingJobPageResponseDto _$AdminCookingJobPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminCookingJobPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = AdminCookingJobPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                AdminCookingJobResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$AdminCookingJobPageResponseDtoToJson(
  AdminCookingJobPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
