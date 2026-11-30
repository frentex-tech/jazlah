//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'dashboard_count_kpi_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DashboardCountKpiResponseDto {
  /// Returns a new [DashboardCountKpiResponseDto] instance.
  DashboardCountKpiResponseDto({

    required  this.today,

    required  this.yesterday,

    required  this.changePercent,
  });

      /// Today so far.
  @JsonKey(
    
    name: r'today',
    required: true,
    includeIfNull: false,
  )


  final int today;



      /// All of yesterday.
  @JsonKey(
    
    name: r'yesterday',
    required: true,
    includeIfNull: false,
  )


  final int yesterday;



      /// Change from yesterday in percent, one decimal (negative: down); null when yesterday is 0.
  @JsonKey(
    
    name: r'changePercent',
    required: true,
    includeIfNull: true,
  )


  final num? changePercent;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DashboardCountKpiResponseDto &&
      other.today == today &&
      other.yesterday == yesterday &&
      other.changePercent == changePercent;

    @override
    int get hashCode =>
        today.hashCode +
        yesterday.hashCode +
        (changePercent == null ? 0 : changePercent.hashCode);

  factory DashboardCountKpiResponseDto.fromJson(Map<String, dynamic> json) => _$DashboardCountKpiResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DashboardCountKpiResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

