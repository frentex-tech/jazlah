//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'charity_stats_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharityStatsResponseDto {
  /// Returns a new [CharityStatsResponseDto] instance.
  CharityStatsResponseDto({

    required  this.month,

    required  this.sharesCount,

    required  this.sacrificesExecuted,

    required  this.familiesServed,
  });

      /// The month, Riyadh calendar `yyyy-MM`: the current one, so far.
  @JsonKey(
    
    name: r'month',
    required: true,
    includeIfNull: false,
  )


  final String month;



      /// Shares paid this month.
  @JsonKey(
    
    name: r'sharesCount',
    required: true,
    includeIfNull: false,
  )


  final int sharesCount;



      /// Batches executed this month.
  @JsonKey(
    
    name: r'sacrificesExecuted',
    required: true,
    includeIfNull: false,
  )


  final int sacrificesExecuted;



      /// Families the batches executed this month served, as recorded at execution (a batch without the figure adds 0).
  @JsonKey(
    
    name: r'familiesServed',
    required: true,
    includeIfNull: false,
  )


  final int familiesServed;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharityStatsResponseDto &&
      other.month == month &&
      other.sharesCount == sharesCount &&
      other.sacrificesExecuted == sacrificesExecuted &&
      other.familiesServed == familiesServed;

    @override
    int get hashCode =>
        month.hashCode +
        sharesCount.hashCode +
        sacrificesExecuted.hashCode +
        familiesServed.hashCode;

  factory CharityStatsResponseDto.fromJson(Map<String, dynamic> json) => _$CharityStatsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharityStatsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

