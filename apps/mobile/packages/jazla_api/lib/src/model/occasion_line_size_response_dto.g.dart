// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_line_size_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionLineSizeResponseDto _$OccasionLineSizeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionLineSizeResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'approxWeightGrams', 'tag']);
  final val = OccasionLineSizeResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    approxWeightGrams: $checkedConvert(
      'approxWeightGrams',
      (v) => (v as num).toInt(),
    ),
    tag: $checkedConvert(
      'tag',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$OccasionLineSizeResponseDtoToJson(
  OccasionLineSizeResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'approxWeightGrams': instance.approxWeightGrams,
  'tag': instance.tag?.toJson(),
};
