// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reviewed_submission_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReviewedSubmissionDto _$ReviewedSubmissionDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReviewedSubmissionDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['submittedAt']);
  final val = ReviewedSubmissionDto(
    submittedAt: $checkedConvert(
      'submittedAt',
      (v) => DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$ReviewedSubmissionDtoToJson(
  ReviewedSubmissionDto instance,
) => <String, dynamic>{'submittedAt': instance.submittedAt.toIso8601String()};
