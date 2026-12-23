//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cook_availability_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookAvailabilityResponseDto {
  /// Returns a new [CookAvailabilityResponseDto] instance.
  CookAvailabilityResponseDto({

    required  this.earliestDate,

    required  this.sameDayCutoff,
  });

      /// The earliest Riyadh day (`yyyy-MM-dd`) cooked food ordered now can be delivered.
  @JsonKey(
    
    name: r'earliestDate',
    required: true,
    includeIfNull: false,
  )


  final DateTime earliestDate;



      /// The time of day (`HH:mm`, Riyadh) cooked orders must be placed by for the soonest day the rules allow; null when there is no cut-off.
  @JsonKey(
    
    name: r'sameDayCutoff',
    required: true,
    includeIfNull: true,
  )


  final String? sameDayCutoff;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookAvailabilityResponseDto &&
      other.earliestDate == earliestDate &&
      other.sameDayCutoff == sameDayCutoff;

    @override
    int get hashCode =>
        earliestDate.hashCode +
        (sameDayCutoff == null ? 0 : sameDayCutoff.hashCode);

  factory CookAvailabilityResponseDto.fromJson(Map<String, dynamic> json) => _$CookAvailabilityResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookAvailabilityResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

