//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/visit_week_slots_response_dto.dart';
import 'package:jazla_api/src/model/visit_weekday_override_response_dto.dart';
import 'package:jazla_api/src/model/visit_date_override_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_visit_overrides_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorVisitOverridesResponseDto {
  /// Returns a new [VendorVisitOverridesResponseDto] instance.
  VendorVisitOverridesResponseDto({

    required  this.weekdays,

    required  this.dates,

    required  this.defaults,
  });

      /// The weekday overrides, Sunday first.
  @JsonKey(
    
    name: r'weekdays',
    required: true,
    includeIfNull: false,
  )


  final List<VisitWeekdayOverrideResponseDto> weekdays;



      /// The date overrides from today on, soonest first.
  @JsonKey(
    
    name: r'dates',
    required: true,
    includeIfNull: false,
  )


  final List<VisitDateOverrideResponseDto> dates;



      /// The admin template (read only), what a weekday without an override uses.
  @JsonKey(
    
    name: r'defaults',
    required: true,
    includeIfNull: false,
  )


  final VisitWeekSlotsResponseDto defaults;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorVisitOverridesResponseDto &&
      other.weekdays == weekdays &&
      other.dates == dates &&
      other.defaults == defaults;

    @override
    int get hashCode =>
        weekdays.hashCode +
        dates.hashCode +
        defaults.hashCode;

  factory VendorVisitOverridesResponseDto.fromJson(Map<String, dynamic> json) => _$VendorVisitOverridesResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorVisitOverridesResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

