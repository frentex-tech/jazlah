//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cooking_job_candidate_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cooking_job_candidate_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingJobCandidateListResponseDto {
  /// Returns a new [CookingJobCandidateListResponseDto] instance.
  CookingJobCandidateListResponseDto({

    required  this.items,
  });

      /// Every active or paused kitchen: available ones first, then by distance.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<CookingJobCandidateResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingJobCandidateListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory CookingJobCandidateListResponseDto.fromJson(Map<String, dynamic> json) => _$CookingJobCandidateListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingJobCandidateListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

