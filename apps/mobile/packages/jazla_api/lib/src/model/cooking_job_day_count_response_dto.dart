//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cooking_job_day_count_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingJobDayCountResponseDto {
  /// Returns a new [CookingJobDayCountResponseDto] instance.
  CookingJobDayCountResponseDto({

    required  this.date,

    required  this.count,
  });

      /// The Riyadh day, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// The jobs due that day that are not cancelled; 0 for none.
  @JsonKey(
    
    name: r'count',
    required: true,
    includeIfNull: false,
  )


  final int count;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingJobDayCountResponseDto &&
      other.date == date &&
      other.count == count;

    @override
    int get hashCode =>
        date.hashCode +
        count.hashCode;

  factory CookingJobDayCountResponseDto.fromJson(Map<String, dynamic> json) => _$CookingJobDayCountResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingJobDayCountResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

