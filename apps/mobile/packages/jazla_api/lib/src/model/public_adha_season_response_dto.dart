//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/adha_phase.dart';
import 'package:jazla_api/src/model/public_adha_day_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_adha_season_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicAdhaSeasonResponseDto {
  /// Returns a new [PublicAdhaSeasonResponseDto] instance.
  PublicAdhaSeasonResponseDto({

    required  this.hijriYear,

    required  this.phase,

    required  this.bookingOpensAt,

    required  this.earlyBookingEndsAt,

    required  this.lastBookingDate,

    required  this.eidDate,

    required  this.cancelUntilHoursBefore,

    required  this.days,
  });

      /// The Hijri year.
  @JsonKey(
    
    name: r'hijriYear',
    required: true,
    includeIfNull: false,
  )


  final int hijriYear;



      /// Where booking stands now: `closed` (not yet open, or ended; show `bookingOpensAt`), `early` or `direct` (both bookable).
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



      /// Hours before its slot until which an Adha order can be cancelled.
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


  final List<PublicAdhaDayResponseDto> days;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicAdhaSeasonResponseDto &&
      other.hijriYear == hijriYear &&
      other.phase == phase &&
      other.bookingOpensAt == bookingOpensAt &&
      other.earlyBookingEndsAt == earlyBookingEndsAt &&
      other.lastBookingDate == lastBookingDate &&
      other.eidDate == eidDate &&
      other.cancelUntilHoursBefore == cancelUntilHoursBefore &&
      other.days == days;

    @override
    int get hashCode =>
        hijriYear.hashCode +
        phase.hashCode +
        bookingOpensAt.hashCode +
        (earlyBookingEndsAt == null ? 0 : earlyBookingEndsAt.hashCode) +
        lastBookingDate.hashCode +
        eidDate.hashCode +
        cancelUntilHoursBefore.hashCode +
        days.hashCode;

  factory PublicAdhaSeasonResponseDto.fromJson(Map<String, dynamic> json) => _$PublicAdhaSeasonResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicAdhaSeasonResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

