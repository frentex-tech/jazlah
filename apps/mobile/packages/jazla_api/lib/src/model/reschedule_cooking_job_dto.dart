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

     this.slotId,
  });

      /// The new Riyadh fulfilment day, `yyyy-MM-dd`: open for the order’s cooked delivery (cutoff, closed days, the day capacity) and, before the meat is sent, with a kitchen that can take the job.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// An Eid al-Adha order’s new slot, one of `date`’s: required for it (ADHA_SLOT_REQUIRED `missing`, `notOnDate`), refused for any other order (`notAdhaCart`). Its own slot again is RESCHEDULE_SAME_DAY; its own day in another slot is allowed.
  @JsonKey(
    
    name: r'slotId',
    required: false,
    includeIfNull: false,
  )


  final String? slotId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RescheduleCookingJobDto &&
      other.date == date &&
      other.slotId == slotId;

    @override
    int get hashCode =>
        date.hashCode +
        slotId.hashCode;

  factory RescheduleCookingJobDto.fromJson(Map<String, dynamic> json) => _$RescheduleCookingJobDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RescheduleCookingJobDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

