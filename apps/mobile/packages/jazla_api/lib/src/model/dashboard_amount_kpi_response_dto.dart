//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'dashboard_amount_kpi_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DashboardAmountKpiResponseDto {
  /// Returns a new [DashboardAmountKpiResponseDto] instance.
  DashboardAmountKpiResponseDto({

    required  this.todayHalalas,

    required  this.yesterdayHalalas,

    required  this.changePercent,
  });

      /// Today so far, in halalas (VAT included). Null only for the average order value on a day without sales.
  @JsonKey(
    
    name: r'todayHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? todayHalalas;



      /// All of yesterday, in halalas. Null only for the average order value on a day without sales.
  @JsonKey(
    
    name: r'yesterdayHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? yesterdayHalalas;



      /// Change from yesterday in percent, one decimal; null when yesterday is 0 or null.
  @JsonKey(
    
    name: r'changePercent',
    required: true,
    includeIfNull: true,
  )


  final num? changePercent;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DashboardAmountKpiResponseDto &&
      other.todayHalalas == todayHalalas &&
      other.yesterdayHalalas == yesterdayHalalas &&
      other.changePercent == changePercent;

    @override
    int get hashCode =>
        (todayHalalas == null ? 0 : todayHalalas.hashCode) +
        (yesterdayHalalas == null ? 0 : yesterdayHalalas.hashCode) +
        (changePercent == null ? 0 : changePercent.hashCode);

  factory DashboardAmountKpiResponseDto.fromJson(Map<String, dynamic> json) => _$DashboardAmountKpiResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DashboardAmountKpiResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

