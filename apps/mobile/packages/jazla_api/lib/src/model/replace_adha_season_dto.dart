//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/adha_day_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'replace_adha_season_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReplaceAdhaSeasonDto {
  /// Returns a new [ReplaceAdhaSeasonDto] instance.
  ReplaceAdhaSeasonDto({

    required  this.hijriYear,

    required  this.bookingOpensAt,

    required  this.earlyBookingEndsAt,

    required  this.lastBookingDate,

    required  this.eidDate,

     this.cancelUntilHoursBefore = 48,

    required  this.days,
  });

      /// The Hijri year of this Eid.
          // minimum: 1440
          // maximum: 1600
  @JsonKey(
    
    name: r'hijriYear',
    required: true,
    includeIfNull: false,
  )


  final int hijriYear;



      /// When booking opens, UTC; not after the end of `lastBookingDate` in Riyadh (`afterLastBookingDate`).
  @JsonKey(
    
    name: r'bookingOpensAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime bookingOpensAt;



      /// When early booking ends, UTC, from `bookingOpensAt` (`beforeBookingOpens`) to the end of `lastBookingDate` in Riyadh (`afterLastBookingDate`); null: no early phase.
  @JsonKey(
    
    name: r'earlyBookingEndsAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? earlyBookingEndsAt;



      /// The last day booking is open, Riyadh calendar `yyyy-MM-dd`; not after the last season day (`afterLastDay`).
  @JsonKey(
    
    name: r'lastBookingDate',
    required: true,
    includeIfNull: false,
  )


  final String lastBookingDate;



      /// Eid day (10 Dhu al-Hijjah), Riyadh calendar `yyyy-MM-dd`.
  @JsonKey(
    
    name: r'eidDate',
    required: true,
    includeIfNull: false,
  )


  final String eidDate;



      /// Hours before its slot starts until which a customer may cancel an Adha order; left out: 48 (the PUT replaces the whole season).
          // minimum: 0
          // maximum: 168
  @JsonKey(
    defaultValue: 48,
    name: r'cancelUntilHoursBefore',
    required: false,
    includeIfNull: false,
  )


  final int? cancelUntilHoursBefore;



      /// The season days, 0 to 4 (empty only while the season is inactive: ADHA_SEASON_EMPTIED). A day or slot left out is removed; one with a live booking cannot be (ADHA_SLOT_HAS_BOOKINGS).
  @JsonKey(
    
    name: r'days',
    required: true,
    includeIfNull: false,
  )


  final List<AdhaDayDto> days;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReplaceAdhaSeasonDto &&
      other.hijriYear == hijriYear &&
      other.bookingOpensAt == bookingOpensAt &&
      other.earlyBookingEndsAt == earlyBookingEndsAt &&
      other.lastBookingDate == lastBookingDate &&
      other.eidDate == eidDate &&
      other.cancelUntilHoursBefore == cancelUntilHoursBefore &&
      other.days == days;

    @override
    int get hashCode =>
        hijriYear.hashCode +
        bookingOpensAt.hashCode +
        (earlyBookingEndsAt == null ? 0 : earlyBookingEndsAt.hashCode) +
        lastBookingDate.hashCode +
        eidDate.hashCode +
        cancelUntilHoursBefore.hashCode +
        days.hashCode;

  factory ReplaceAdhaSeasonDto.fromJson(Map<String, dynamic> json) => _$ReplaceAdhaSeasonDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReplaceAdhaSeasonDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

