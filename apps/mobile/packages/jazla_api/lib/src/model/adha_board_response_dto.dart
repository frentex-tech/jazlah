//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/adha_board_thresholds_response_dto.dart';
import 'package:jazla_api/src/model/adha_board_day_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_board_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaBoardResponseDto {
  /// Returns a new [AdhaBoardResponseDto] instance.
  AdhaBoardResponseDto({

    required  this.hijriYear,

    required  this.phase,

    required  this.thresholds,

    required  this.vendorCount,

    required  this.days,
  });

      /// The Hijri year of the season.
  @JsonKey(
    
    name: r'hijriYear',
    required: true,
    includeIfNull: false,
  )


  final int hijriYear;



      /// Where booking stands now: `closed`, `early` or `direct`.
  @JsonKey(
    
    name: r'phase',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdhaBoardResponseDtoPhaseEnum.unknownDefaultOpenApi,
  )


  final AdhaBoardResponseDtoPhaseEnum phase;



      /// The thresholds of `status`.
  @JsonKey(
    
    name: r'thresholds',
    required: true,
    includeIfNull: false,
  )


  final AdhaBoardThresholdsResponseDto thresholds;



      /// The vendors counted: active vendors with at least one published Adha product; 1 with `vendorId`.
  @JsonKey(
    
    name: r'vendorCount',
    required: true,
    includeIfNull: false,
  )


  final int vendorCount;



      /// The season days, by date.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaBoardDayResponseDto> days;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaBoardResponseDto &&
      other.hijriYear == hijriYear &&
      other.phase == phase &&
      other.thresholds == thresholds &&
      other.vendorCount == vendorCount &&
      other.days == days;

    @override
    int get hashCode =>
        hijriYear.hashCode +
        phase.hashCode +
        thresholds.hashCode +
        vendorCount.hashCode +
        days.hashCode;

  factory AdhaBoardResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaBoardResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaBoardResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Where booking stands now: `closed`, `early` or `direct`.
enum AdhaBoardResponseDtoPhaseEnum {
    /// Where booking stands now: `closed`, `early` or `direct`.
@JsonValue(r'closed')
closed(r'closed'),
    /// Where booking stands now: `closed`, `early` or `direct`.
@JsonValue(r'early')
early(r'early'),
    /// Where booking stands now: `closed`, `early` or `direct`.
@JsonValue(r'direct')
direct(r'direct'),
    /// Where booking stands now: `closed`, `early` or `direct`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdhaBoardResponseDtoPhaseEnum(this.value);

final String value;

@override
String toString() => value;
}


