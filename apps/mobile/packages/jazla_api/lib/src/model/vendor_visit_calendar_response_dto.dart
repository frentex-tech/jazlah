//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_calendar_day_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_visit_calendar_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorVisitCalendarResponseDto {
  /// Returns a new [VendorVisitCalendarResponseDto] instance.
  VendorVisitCalendarResponseDto({

    required  this.days,
  });

      /// Every day from `from` to `to`.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<VisitCalendarDayResponseDto> days;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorVisitCalendarResponseDto &&
      other.days == days;

    @override
    int get hashCode =>
        days.hashCode;

  factory VendorVisitCalendarResponseDto.fromJson(Map<String, dynamic> json) => _$VendorVisitCalendarResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorVisitCalendarResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

