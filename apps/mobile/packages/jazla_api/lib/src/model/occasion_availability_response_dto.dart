//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_day_response_dto.dart';
import 'package:jazla_api/src/model/occasion_pickup_point_response_dto.dart';
import 'package:jazla_api/src/model/time_window_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_availability_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionAvailabilityResponseDto {
  /// Returns a new [OccasionAvailabilityResponseDto] instance.
  OccasionAvailabilityResponseDto({

    required  this.covered,

    required  this.earliestDate,

    required  this.days,

    required  this.arrivalWindows,

    required  this.pickupPoint,
  });

      /// Whether we deliver to the address; false: «العنوان خارج نطاق التوصيل» and no days. Always true for pickup.
  @JsonKey(
    
    name: r'covered',
    required: true,
    includeIfNull: false,
  )


  final bool covered;



      /// The first day that can be chosen (today + the lead days, one more once today’s cut-off has passed); null when it falls past the booking horizon.
  @JsonKey(
    
    name: r'earliestDate',
    required: true,
    includeIfNull: true,
  )


  final String? earliestDate;



      /// Each day from `earliestDate` to the end of the booking horizon; empty when not covered.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionDayResponseDto> days;



      /// The arrival windows to choose from («وقت الوصول»).
  @JsonKey(
    
    name: r'arrivalWindows',
    required: true,
    includeIfNull: false,
  )


  final List<TimeWindowDto> arrivalWindows;



      /// For pickup, where to collect; null for delivery.
  @JsonKey(
    
    name: r'pickupPoint',
    required: true,
    includeIfNull: true,
  )


  final OccasionPickupPointResponseDto? pickupPoint;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionAvailabilityResponseDto &&
      other.covered == covered &&
      other.earliestDate == earliestDate &&
      other.days == days &&
      other.arrivalWindows == arrivalWindows &&
      other.pickupPoint == pickupPoint;

    @override
    int get hashCode =>
        covered.hashCode +
        (earliestDate == null ? 0 : earliestDate.hashCode) +
        days.hashCode +
        arrivalWindows.hashCode +
        (pickupPoint == null ? 0 : pickupPoint.hashCode);

  factory OccasionAvailabilityResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionAvailabilityResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionAvailabilityResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

