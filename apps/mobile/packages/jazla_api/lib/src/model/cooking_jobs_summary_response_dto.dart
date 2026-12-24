//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cooking_job_day_count_response_dto.dart';
import 'package:jazla_api/src/model/cooking_jobs_no_kitchen_response_dto.dart';
import 'package:jazla_api/src/model/cooking_job_kpis_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cooking_jobs_summary_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingJobsSummaryResponseDto {
  /// Returns a new [CookingJobsSummaryResponseDto] instance.
  CookingJobsSummaryResponseDto({

    required  this.days,

    required  this.date,

    required  this.kpis,

    required  this.noKitchen,
  });

      /// Every day from `from` to `to`, in order, with `count` 0 on days without jobs.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<CookingJobDayCountResponseDto> days;



      /// The Riyadh day of `kpis` and `noKitchen`, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// The KPI groups of `date`.
  @JsonKey(
    
    name: r'kpis',
    required: true,
    includeIfNull: false,
  )


  final CookingJobKpisResponseDto kpis;



      /// The jobs of `date` that no kitchen can take now.
  @JsonKey(
    
    name: r'noKitchen',
    required: true,
    includeIfNull: false,
  )


  final CookingJobsNoKitchenResponseDto noKitchen;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingJobsSummaryResponseDto &&
      other.days == days &&
      other.date == date &&
      other.kpis == kpis &&
      other.noKitchen == noKitchen;

    @override
    int get hashCode =>
        days.hashCode +
        date.hashCode +
        kpis.hashCode +
        noKitchen.hashCode;

  factory CookingJobsSummaryResponseDto.fromJson(Map<String, dynamic> json) => _$CookingJobsSummaryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingJobsSummaryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

