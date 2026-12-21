// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'story_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StoryCountsResponseDto _$StoryCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('StoryCountsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'pending',
      'approved',
      'expired',
      'rejected',
      'hidden',
      'publishedThisWeek',
      'avgReviewMinutes',
      'pointsAwarded',
    ],
  );
  final val = StoryCountsResponseDto(
    pending: $checkedConvert('pending', (v) => (v as num).toInt()),
    approved: $checkedConvert('approved', (v) => (v as num).toInt()),
    expired: $checkedConvert('expired', (v) => (v as num).toInt()),
    rejected: $checkedConvert('rejected', (v) => (v as num).toInt()),
    hidden: $checkedConvert('hidden', (v) => (v as num).toInt()),
    publishedThisWeek: $checkedConvert(
      'publishedThisWeek',
      (v) => (v as num).toInt(),
    ),
    avgReviewMinutes: $checkedConvert(
      'avgReviewMinutes',
      (v) => (v as num?)?.toInt(),
    ),
    pointsAwarded: $checkedConvert('pointsAwarded', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$StoryCountsResponseDtoToJson(
  StoryCountsResponseDto instance,
) => <String, dynamic>{
  'pending': instance.pending,
  'approved': instance.approved,
  'expired': instance.expired,
  'rejected': instance.rejected,
  'hidden': instance.hidden,
  'publishedThisWeek': instance.publishedThisWeek,
  'avgReviewMinutes': instance.avgReviewMinutes,
  'pointsAwarded': instance.pointsAwarded,
};
