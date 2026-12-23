//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/time_window_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_settings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionSettingsResponseDto {
  /// Returns a new [OccasionSettingsResponseDto] instance.
  OccasionSettingsResponseDto({

    required  this.depositPct,

    required  this.reviewThresholdCarcasses,

    required  this.reviewThresholdHalalas,

    required  this.balanceDueDaysBefore,

    required  this.quoteValidityHours,

    required  this.carcassesPerDay,

    required  this.arrivalWindows,

    required  this.productIds,
  });

      /// The deposit’s share of a quote in percent, 1 to 100 (100: no balance).
          // minimum: 1
          // maximum: 100
  @JsonKey(
    
    name: r'depositPct',
    required: true,
    includeIfNull: false,
  )


  final int depositPct;



      /// More carcasses than this in a request: an admin quotes it. 1 to 100.
          // minimum: 1
          // maximum: 100
  @JsonKey(
    
    name: r'reviewThresholdCarcasses',
    required: true,
    includeIfNull: false,
  )


  final int reviewThresholdCarcasses;



      /// An estimate above this, in halalas: an admin quotes it. 0 to 100000000.
          // minimum: 0
          // maximum: 100000000
  @JsonKey(
    
    name: r'reviewThresholdHalalas',
    required: true,
    includeIfNull: false,
  )


  final int reviewThresholdHalalas;



      /// The balance is due at 00:00 Riyadh this many days before the event. 0 to 30.
          // minimum: 0
          // maximum: 30
  @JsonKey(
    
    name: r'balanceDueDaysBefore',
    required: true,
    includeIfNull: false,
  )


  final int balanceDueDaysBefore;



      /// How long a quote lasts, in hours. 1 to 168.
          // minimum: 1
          // maximum: 168
  @JsonKey(
    
    name: r'quoteValidityHours',
    required: true,
    includeIfNull: false,
  )


  final int quoteValidityHours;



      /// Occasion carcasses per event day. 1 to 1000.
          // minimum: 1
          // maximum: 1000
  @JsonKey(
    
    name: r'carcassesPerDay',
    required: true,
    includeIfNull: false,
  )


  final int carcassesPerDay;



      /// The arrival windows a request can choose (Riyadh), 1 to 6, none overlapping.
  @JsonKey(
    
    name: r'arrivalWindows',
    required: true,
    includeIfNull: false,
  )


  final List<TimeWindowDto> arrivalWindows;



      /// The platform vendor’s products on offer, in display order.
  @JsonKey(
    
    name: r'productIds',
    required: true,
    includeIfNull: false,
  )


  final List<String> productIds;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionSettingsResponseDto &&
      other.depositPct == depositPct &&
      other.reviewThresholdCarcasses == reviewThresholdCarcasses &&
      other.reviewThresholdHalalas == reviewThresholdHalalas &&
      other.balanceDueDaysBefore == balanceDueDaysBefore &&
      other.quoteValidityHours == quoteValidityHours &&
      other.carcassesPerDay == carcassesPerDay &&
      other.arrivalWindows == arrivalWindows &&
      other.productIds == productIds;

    @override
    int get hashCode =>
        depositPct.hashCode +
        reviewThresholdCarcasses.hashCode +
        reviewThresholdHalalas.hashCode +
        balanceDueDaysBefore.hashCode +
        quoteValidityHours.hashCode +
        carcassesPerDay.hashCode +
        arrivalWindows.hashCode +
        productIds.hashCode;

  factory OccasionSettingsResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionSettingsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionSettingsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

