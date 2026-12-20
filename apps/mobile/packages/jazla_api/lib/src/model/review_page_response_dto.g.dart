// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'review_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReviewPageResponseDto _$ReviewPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReviewPageResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['summary', 'items', 'nextCursor']);
  final val = ReviewPageResponseDto(
    summary: $checkedConvert(
      'summary',
      (v) => RatingSummaryResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => ReviewResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$ReviewPageResponseDtoToJson(
  ReviewPageResponseDto instance,
) => <String, dynamic>{
  'summary': instance.summary.toJson(),
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
