//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'earnings_totals_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class EarningsTotalsResponseDto {
  /// Returns a new [EarningsTotalsResponseDto] instance.
  EarningsTotalsResponseDto({

    required  this.salesHalalas,

    required  this.commissionHalalas,

    required  this.netHalalas,

    required  this.completedOrders,
  });

      /// Sales, net of VAT, minus refunds after delivery.
  @JsonKey(
    
    name: r'salesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int salesHalalas;



      /// Jazlah’s commission, net of reversals.
  @JsonKey(
    
    name: r'commissionHalalas',
    required: true,
    includeIfNull: false,
  )


  final int commissionHalalas;



      /// Sales minus commission.
  @JsonKey(
    
    name: r'netHalalas',
    required: true,
    includeIfNull: false,
  )


  final int netHalalas;



      /// Orders delivered or collected in those days.
  @JsonKey(
    
    name: r'completedOrders',
    required: true,
    includeIfNull: false,
  )


  final int completedOrders;





    @override
    bool operator ==(Object other) => identical(this, other) || other is EarningsTotalsResponseDto &&
      other.salesHalalas == salesHalalas &&
      other.commissionHalalas == commissionHalalas &&
      other.netHalalas == netHalalas &&
      other.completedOrders == completedOrders;

    @override
    int get hashCode =>
        salesHalalas.hashCode +
        commissionHalalas.hashCode +
        netHalalas.hashCode +
        completedOrders.hashCode;

  factory EarningsTotalsResponseDto.fromJson(Map<String, dynamic> json) => _$EarningsTotalsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$EarningsTotalsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

