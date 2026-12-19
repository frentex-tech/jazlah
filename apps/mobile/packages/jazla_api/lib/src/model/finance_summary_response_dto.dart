//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'finance_summary_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FinanceSummaryResponseDto {
  /// Returns a new [FinanceSummaryResponseDto] instance.
  FinanceSummaryResponseDto({

    required  this.salesHalalas,

    required  this.commissionHalalas,

    required  this.previousSalesHalalas,

    required  this.previousCommissionHalalas,

    required  this.vendorDuesHalalas,

    required  this.onHoldHalalas,
  });

      /// The stores’ sales in the range: delivered or collected orders, net of VAT, minus refunds after delivery.
  @JsonKey(
    
    name: r'salesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int salesHalalas;



      /// Jazlah’s commission on those sales, net of reversals.
  @JsonKey(
    
    name: r'commissionHalalas',
    required: true,
    includeIfNull: false,
  )


  final int commissionHalalas;



      /// The sales of the days just before the range, as many days.
  @JsonKey(
    
    name: r'previousSalesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int previousSalesHalalas;



      /// The commission of the days just before the range.
  @JsonKey(
    
    name: r'previousCommissionHalalas',
    required: true,
    includeIfNull: false,
  )


  final int previousCommissionHalalas;



      /// What Jazlah owes active stores now: the sum of their positive balances.
  @JsonKey(
    
    name: r'vendorDuesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int vendorDuesHalalas;



      /// The positive balances of suspended stores now, held back from payouts.
  @JsonKey(
    
    name: r'onHoldHalalas',
    required: true,
    includeIfNull: false,
  )


  final int onHoldHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FinanceSummaryResponseDto &&
      other.salesHalalas == salesHalalas &&
      other.commissionHalalas == commissionHalalas &&
      other.previousSalesHalalas == previousSalesHalalas &&
      other.previousCommissionHalalas == previousCommissionHalalas &&
      other.vendorDuesHalalas == vendorDuesHalalas &&
      other.onHoldHalalas == onHoldHalalas;

    @override
    int get hashCode =>
        salesHalalas.hashCode +
        commissionHalalas.hashCode +
        previousSalesHalalas.hashCode +
        previousCommissionHalalas.hashCode +
        vendorDuesHalalas.hashCode +
        onHoldHalalas.hashCode;

  factory FinanceSummaryResponseDto.fromJson(Map<String, dynamic> json) => _$FinanceSummaryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FinanceSummaryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

