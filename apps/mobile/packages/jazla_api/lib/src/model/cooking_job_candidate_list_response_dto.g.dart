// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cooking_job_candidate_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CookingJobCandidateListResponseDto _$CookingJobCandidateListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CookingJobCandidateListResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = CookingJobCandidateListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => CookingJobCandidateResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CookingJobCandidateListResponseDtoToJson(
  CookingJobCandidateListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
