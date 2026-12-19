//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/next_payout_response_dto.dart';
import 'package:jazla_api/src/model/payout_account_response_dto.dart';
import 'package:jazla_api/src/model/earnings_totals_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_earnings_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorEarningsResponseDto {
  /// Returns a new [VendorEarningsResponseDto] instance.
  VendorEarningsResponseDto({

    required  this.balanceHalalas,

    required  this.commissionBasisPoints,

    required  this.current,

    required  this.previous,

    required  this.nextPayout,

    required  this.payoutAccount,

    required  this.payoutDay,
  });

      /// What Jazlah owes the store now, in halalas (every ledger entry summed).
  @JsonKey(
    
    name: r'balanceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int balanceHalalas;



      /// The store’s commission now, in basis points (1200 = 12%); an order keeps the rate it was placed with.
  @JsonKey(
    
    name: r'commissionBasisPoints',
    required: true,
    includeIfNull: false,
  )


  final int commissionBasisPoints;



      /// The range’s totals.
  @JsonKey(
    
    name: r'current',
    required: true,
    includeIfNull: false,
  )


  final EarningsTotalsResponseDto current;



      /// The totals of as many days just before the range, for the trend.
  @JsonKey(
    
    name: r'previous',
    required: true,
    includeIfNull: false,
  )


  final EarningsTotalsResponseDto previous;



      /// The next payout; null with nothing to pay.
  @JsonKey(
    
    name: r'nextPayout',
    required: true,
    includeIfNull: true,
  )


  final NextPayoutResponseDto? nextPayout;



      /// Where payouts go; null until the store gave bank details.
  @JsonKey(
    
    name: r'payoutAccount',
    required: true,
    includeIfNull: true,
  )


  final PayoutAccountResponseDto? payoutAccount;



      /// The day of the week payouts are made (an admin setting).
  @JsonKey(
    
    name: r'payoutDay',
    required: true,
    includeIfNull: false,
  unknownEnumValue: VendorEarningsResponseDtoPayoutDayEnum.unknownDefaultOpenApi,
  )


  final VendorEarningsResponseDtoPayoutDayEnum payoutDay;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorEarningsResponseDto &&
      other.balanceHalalas == balanceHalalas &&
      other.commissionBasisPoints == commissionBasisPoints &&
      other.current == current &&
      other.previous == previous &&
      other.nextPayout == nextPayout &&
      other.payoutAccount == payoutAccount &&
      other.payoutDay == payoutDay;

    @override
    int get hashCode =>
        balanceHalalas.hashCode +
        commissionBasisPoints.hashCode +
        current.hashCode +
        previous.hashCode +
        (nextPayout == null ? 0 : nextPayout.hashCode) +
        (payoutAccount == null ? 0 : payoutAccount.hashCode) +
        payoutDay.hashCode;

  factory VendorEarningsResponseDto.fromJson(Map<String, dynamic> json) => _$VendorEarningsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorEarningsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The day of the week payouts are made (an admin setting).
enum VendorEarningsResponseDtoPayoutDayEnum {
    /// The day of the week payouts are made (an admin setting).
@JsonValue(r'sunday')
sunday(r'sunday'),
    /// The day of the week payouts are made (an admin setting).
@JsonValue(r'monday')
monday(r'monday'),
    /// The day of the week payouts are made (an admin setting).
@JsonValue(r'tuesday')
tuesday(r'tuesday'),
    /// The day of the week payouts are made (an admin setting).
@JsonValue(r'wednesday')
wednesday(r'wednesday'),
    /// The day of the week payouts are made (an admin setting).
@JsonValue(r'thursday')
thursday(r'thursday'),
    /// The day of the week payouts are made (an admin setting).
@JsonValue(r'friday')
friday(r'friday'),
    /// The day of the week payouts are made (an admin setting).
@JsonValue(r'saturday')
saturday(r'saturday'),
    /// The day of the week payouts are made (an admin setting).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const VendorEarningsResponseDtoPayoutDayEnum(this.value);

final String value;

@override
String toString() => value;
}


