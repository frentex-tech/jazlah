//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'charity_report_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CharityReportResponseDto {
  /// Returns a new [CharityReportResponseDto] instance.
  CharityReportResponseDto({

    required  this.contributionsCount,

    required  this.sharesSold,

    required  this.amountHalalas,

    required  this.contributorsCount,

    required  this.sacrificesExecuted,

    required  this.sacrificesFull,

    required  this.sacrificesOpen,
  });

      /// Paid contributions in the period.
  @JsonKey(
    
    name: r'contributionsCount',
    required: true,
    includeIfNull: false,
  )


  final int contributionsCount;



      /// Shares they bought.
  @JsonKey(
    
    name: r'sharesSold',
    required: true,
    includeIfNull: false,
  )


  final int sharesSold;



      /// What they paid, in halalas.
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// Distinct customers who contributed.
  @JsonKey(
    
    name: r'contributorsCount',
    required: true,
    includeIfNull: false,
  )


  final int contributorsCount;



      /// Sacrifices executed in the period.
  @JsonKey(
    
    name: r'sacrificesExecuted',
    required: true,
    includeIfNull: false,
  )


  final int sacrificesExecuted;



      /// Sacrifices full and waiting to be executed now.
  @JsonKey(
    
    name: r'sacrificesFull',
    required: true,
    includeIfNull: false,
  )


  final int sacrificesFull;



      /// Sacrifices open now.
  @JsonKey(
    
    name: r'sacrificesOpen',
    required: true,
    includeIfNull: false,
  )


  final int sacrificesOpen;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CharityReportResponseDto &&
      other.contributionsCount == contributionsCount &&
      other.sharesSold == sharesSold &&
      other.amountHalalas == amountHalalas &&
      other.contributorsCount == contributorsCount &&
      other.sacrificesExecuted == sacrificesExecuted &&
      other.sacrificesFull == sacrificesFull &&
      other.sacrificesOpen == sacrificesOpen;

    @override
    int get hashCode =>
        contributionsCount.hashCode +
        sharesSold.hashCode +
        amountHalalas.hashCode +
        contributorsCount.hashCode +
        sacrificesExecuted.hashCode +
        sacrificesFull.hashCode +
        sacrificesOpen.hashCode;

  factory CharityReportResponseDto.fromJson(Map<String, dynamic> json) => _$CharityReportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CharityReportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

