//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_day_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_day_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionDayResponseDto {
  /// Returns a new [OccasionDayResponseDto] instance.
  OccasionDayResponseDto({

    required  this.date,

    required  this.status,

    required  this.remaining,
  });

      /// The Riyadh day, `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final String date;



      /// `available`, `full` (no carcasses left: «مكتمل») or `closed` («مغلق»).
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionDayStatus.unknownDefaultOpenApi,
  )


  final OccasionDayStatus status;



      /// How many carcasses that day can still take; 0 when full or closed.
  @JsonKey(
    
    name: r'remaining',
    required: true,
    includeIfNull: false,
  )


  final int remaining;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionDayResponseDto &&
      other.date == date &&
      other.status == status &&
      other.remaining == remaining;

    @override
    int get hashCode =>
        date.hashCode +
        status.hashCode +
        remaining.hashCode;

  factory OccasionDayResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionDayResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionDayResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

