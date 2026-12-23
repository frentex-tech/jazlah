//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'reschedule_cooking_job_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RescheduleCookingJobDto {
  /// Returns a new [RescheduleCookingJobDto] instance.
  RescheduleCookingJobDto({

    required  this.date,
  });

      /// The new Riyadh fulfilment day, `yyyy-MM-dd`: open for the order’s cooked delivery (cutoff, closed days, the day capacity) and, before the meat is sent, with a kitchen that can take the job.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RescheduleCookingJobDto &&
      other.date == date;

    @override
    int get hashCode =>
        date.hashCode;

  factory RescheduleCookingJobDto.fromJson(Map<String, dynamic> json) => _$RescheduleCookingJobDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RescheduleCookingJobDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

