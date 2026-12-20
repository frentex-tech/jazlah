// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'review_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReviewResponseDto _$ReviewResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReviewResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['id', 'authorName', 'stars', 'comment', 'createdAt'],
  );
  final val = ReviewResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    authorName: $checkedConvert('authorName', (v) => v as String),
    stars: $checkedConvert('stars', (v) => (v as num).toInt()),
    comment: $checkedConvert('comment', (v) => v as String?),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$ReviewResponseDtoToJson(ReviewResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'authorName': instance.authorName,
      'stars': instance.stars,
      'comment': instance.comment,
      'createdAt': instance.createdAt.toIso8601String(),
    };
