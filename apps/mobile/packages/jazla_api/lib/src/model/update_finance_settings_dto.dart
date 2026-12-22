//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_finance_settings_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateFinanceSettingsDto {
  /// Returns a new [UpdateFinanceSettingsDto] instance.
  UpdateFinanceSettingsDto({

    required  this.defaultCommissionBasisPoints,

    required  this.payoutDay,

     this.minPayoutHalalas,
  });

      /// The commission proposed for new stores, in basis points, 0 to 10000; stores already approved keep theirs.
          // minimum: 0
          // maximum: 10000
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
  unknownEnumValue: UpdateFinanceSettingsDtoPayoutDayEnum.unknownDefaultOpenApi,
  )


  final UpdateFinanceSettingsDtoPayoutDayEnum payoutDay;



      /// Minimum balance in halalas to schedule a weekly payout (default 10000 = 100 SAR); balances below roll over.
          // minimum: 0
  @JsonKey(
    
    name: r'minPayoutHalalas',
    required: false,
    includeIfNull: false,
  )


  final int? minPayoutHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateFinanceSettingsDto &&
      other.defaultCommissionBasisPoints == defaultCommissionBasisPoints &&
      other.payoutDay == payoutDay &&
      other.minPayoutHalalas == minPayoutHalalas;

    @override
    int get hashCode =>
        defaultCommissionBasisPoints.hashCode +
        payoutDay.hashCode +
        minPayoutHalalas.hashCode;

  factory UpdateFinanceSettingsDto.fromJson(Map<String, dynamic> json) => _$UpdateFinanceSettingsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateFinanceSettingsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The Riyadh weekday stores are paid.
enum UpdateFinanceSettingsDtoPayoutDayEnum {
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

const UpdateFinanceSettingsDtoPayoutDayEnum(this.value);

final String value;

@override
String toString() => value;
}


