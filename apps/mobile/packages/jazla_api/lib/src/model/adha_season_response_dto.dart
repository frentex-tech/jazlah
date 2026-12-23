//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/adha_updated_by_response_dto.dart';
import 'package:jazla_api/src/model/adha_phase.dart';
import 'package:jazla_api/src/model/adha_day_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'adha_season_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdhaSeasonResponseDto {
  /// Returns a new [AdhaSeasonResponseDto] instance.
  AdhaSeasonResponseDto({

    required  this.id,

    required  this.hijriYear,

    required  this.isActive,

    required  this.phase,

    required  this.bookingOpensAt,

    required  this.earlyBookingEndsAt,

    required  this.lastBookingDate,

    required  this.eidDate,

    required  this.cancelUntilHoursBefore,

    required  this.days,

    required  this.updatedAt,

    required  this.updatedBy,
  });

      /// The season’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The Hijri year.
  @JsonKey(
    
    name: r'hijriYear',
    required: true,
    includeIfNull: false,
  )


  final int hijriYear;



      /// Whether the season is on (activate, deactivate).
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;



      /// Where booking stands now: `closed` (inactive, not yet open, or ended), `early` or `direct`; computed on every read.
  @JsonKey(
    
    name: r'phase',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdhaPhase.unknownDefaultOpenApi,
  )


  final AdhaPhase phase;



      /// When booking opens, UTC.
  @JsonKey(
    
    name: r'bookingOpensAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime bookingOpensAt;



      /// When early booking ends, UTC; null: no early phase.
  @JsonKey(
    
    name: r'earlyBookingEndsAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? earlyBookingEndsAt;



      /// The last day booking is open, Riyadh `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'lastBookingDate',
    required: true,
    includeIfNull: false,
  )


  final String lastBookingDate;



      /// Eid day, Riyadh `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'eidDate',
    required: true,
    includeIfNull: false,
  )


  final String eidDate;



      /// Hours before its slot until which a customer may cancel.
  @JsonKey(
    
    name: r'cancelUntilHoursBefore',
    required: true,
    includeIfNull: false,
  )


  final int cancelUntilHoursBefore;



      /// The season days, by date.
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaDayResponseDto> days;



      /// When it was last saved, activated or deactivated, UTC.
  @JsonKey(
    
    name: r'updatedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime updatedAt;



      /// Who did it.
  @JsonKey(
    
    name: r'updatedBy',
    required: true,
    includeIfNull: false,
  )


  final AdhaUpdatedByResponseDto updatedBy;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdhaSeasonResponseDto &&
      other.id == id &&
      other.hijriYear == hijriYear &&
      other.isActive == isActive &&
      other.phase == phase &&
      other.bookingOpensAt == bookingOpensAt &&
      other.earlyBookingEndsAt == earlyBookingEndsAt &&
      other.lastBookingDate == lastBookingDate &&
      other.eidDate == eidDate &&
      other.cancelUntilHoursBefore == cancelUntilHoursBefore &&
      other.days == days &&
      other.updatedAt == updatedAt &&
      other.updatedBy == updatedBy;

    @override
    int get hashCode =>
        id.hashCode +
        hijriYear.hashCode +
        isActive.hashCode +
        phase.hashCode +
        bookingOpensAt.hashCode +
        (earlyBookingEndsAt == null ? 0 : earlyBookingEndsAt.hashCode) +
        lastBookingDate.hashCode +
        eidDate.hashCode +
        cancelUntilHoursBefore.hashCode +
        days.hashCode +
        updatedAt.hashCode +
        updatedBy.hashCode;

  factory AdhaSeasonResponseDto.fromJson(Map<String, dynamic> json) => _$AdhaSeasonResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdhaSeasonResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

