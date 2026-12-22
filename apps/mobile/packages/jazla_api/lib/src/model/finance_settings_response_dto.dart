//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'finance_settings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FinanceSettingsResponseDto {
  /// Returns a new [FinanceSettingsResponseDto] instance.
  FinanceSettingsResponseDto({

    required  this.defaultCommissionBasisPoints,

    required  this.payoutDay,

    required  this.minPayoutHalalas,
  });

      /// The commission proposed when approving a new store, in basis points (1200 = 12%); each store keeps its own rate, each order the rate it was placed with.
  @JsonKey(
    
    name: r'defaultCommissionBasisPoints',
    required: true,
    includeIfNull: false,
  )


  final int defaultCommissionBasisPoints;



      /// The Riyadh weekday stores are paid.
  @JsonKey(
    
    name: r'payoutDay',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FinanceSettingsResponseDtoPayoutDayEnum.unknownDefaultOpenApi,
  )


  final FinanceSettingsResponseDtoPayoutDayEnum payoutDay;



      /// Minimum balance in halalas to schedule a weekly payout (10000 = 100 SAR); balances below roll over to next week.
          // minimum: 0
  @JsonKey(
    
    name: r'minPayoutHalalas',
    required: true,
    includeIfNull: false,
  )


  final int minPayoutHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FinanceSettingsResponseDto &&
      other.defaultCommissionBasisPoints == defaultCommissionBasisPoints &&
      other.payoutDay == payoutDay &&
      other.minPayoutHalalas == minPayoutHalalas;

    @override
    int get hashCode =>
        defaultCommissionBasisPoints.hashCode +
        payoutDay.hashCode +
        minPayoutHalalas.hashCode;

  factory FinanceSettingsResponseDto.fromJson(Map<String, dynamic> json) => _$FinanceSettingsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FinanceSettingsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The Riyadh weekday stores are paid.
enum FinanceSettingsResponseDtoPayoutDayEnum {
    /// The Riyadh weekday stores are paid.
@JsonValue(r'sunday')
sunday(r'sunday'),
    /// The Riyadh weekday stores are paid.
@JsonValue(r'monday')
monday(r'monday'),
    /// The Riyadh weekday stores are paid.
@JsonValue(r'tuesday')
tuesday(r'tuesday'),
    /// The Riyadh weekday stores are paid.
@JsonValue(r'wednesday')
wednesday(r'wednesday'),
    /// The Riyadh weekday stores are paid.
@JsonValue(r'thursday')
thursday(r'thursday'),
    /// The Riyadh weekday stores are paid.
@JsonValue(r'friday')
friday(r'friday'),
    /// The Riyadh weekday stores are paid.
@JsonValue(r'saturday')
saturday(r'saturday'),
    /// The Riyadh weekday stores are paid.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const FinanceSettingsResponseDtoPayoutDayEnum(this.value);

final String value;

@override
String toString() => value;
}


