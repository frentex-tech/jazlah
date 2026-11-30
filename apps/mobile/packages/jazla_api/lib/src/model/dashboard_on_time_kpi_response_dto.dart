//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'dashboard_on_time_kpi_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DashboardOnTimeKpiResponseDto {
  /// Returns a new [DashboardOnTimeKpiResponseDto] instance.
  DashboardOnTimeKpiResponseDto({

    required  this.todayPercent,

    required  this.yesterdayPercent,

    required  this.changePoints,
  });

      /// Of the orders handed over today (moved to `delivered` or `collected`), the percent handed over on or before their fulfilment day, one decimal; null when none was handed over.
  @JsonKey(
    
    name: r'todayPercent',
    required: true,
    includeIfNull: true,
  )


  final num? todayPercent;



      /// The same for yesterday; null when none was handed over.
  @JsonKey(
    
    name: r'yesterdayPercent',
    required: true,
    includeIfNull: true,
  )


  final num? yesterdayPercent;



      /// Today minus yesterday, in percentage points; null when either is null.
  @JsonKey(
    
    name: r'changePoints',
    required: true,
    includeIfNull: true,
  )


  final num? changePoints;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DashboardOnTimeKpiResponseDto &&
      other.todayPercent == todayPercent &&
      other.yesterdayPercent == yesterdayPercent &&
      other.changePoints == changePoints;

    @override
    int get hashCode =>
        (todayPercent == null ? 0 : todayPercent.hashCode) +
        (yesterdayPercent == null ? 0 : yesterdayPercent.hashCode) +
        (changePoints == null ? 0 : changePoints.hashCode);

  factory DashboardOnTimeKpiResponseDto.fromJson(Map<String, dynamic> json) => _$DashboardOnTimeKpiResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DashboardOnTimeKpiResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

