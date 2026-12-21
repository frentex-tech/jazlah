//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'vat_report_row_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VatReportRowResponseDto {
  /// Returns a new [VatReportRowResponseDto] instance.
  VatReportRowResponseDto({

    required  this.date,

    required  this.orders,

    required  this.totalHalalas,

    required  this.vatHalalas,

    required  this.refundedHalalas,

    required  this.refundedVatHalalas,

    required  this.netVatHalalas,
  });

      /// The Riyadh day the orders were delivered or collected.
  @JsonKey(
    
    name: r'date',
    required: true,
    includeIfNull: false,
  )


  final DateTime date;



      /// Orders delivered or collected that day.
  @JsonKey(
    
    name: r'orders',
    required: true,
    includeIfNull: false,
  )


  final int orders;



      /// Their totals, VAT included.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// Their output VAT (each order’s VAT as charged).
  @JsonKey(
    
    name: r'vatHalalas',
    required: true,
    includeIfNull: false,
  )


  final int vatHalalas;



      /// The day’s refunds made (pending or done, not failed) of orders delivered or collected, VAT included (QA M-8).
  @JsonKey(
    
    name: r'refundedHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundedHalalas;



      /// The VAT those refunds give back: each refund round-half-up(amount × 15 / 115).
  @JsonKey(
    
    name: r'refundedVatHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundedVatHalalas;



      /// Output VAT less the refunds’ VAT (`vatHalalas − refundedVatHalalas`); below 0 on a day of refunds only.
  @JsonKey(
    
    name: r'netVatHalalas',
    required: true,
    includeIfNull: false,
  )


  final int netVatHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VatReportRowResponseDto &&
      other.date == date &&
      other.orders == orders &&
      other.totalHalalas == totalHalalas &&
      other.vatHalalas == vatHalalas &&
      other.refundedHalalas == refundedHalalas &&
      other.refundedVatHalalas == refundedVatHalalas &&
      other.netVatHalalas == netVatHalalas;

    @override
    int get hashCode =>
        date.hashCode +
        orders.hashCode +
        totalHalalas.hashCode +
        vatHalalas.hashCode +
        refundedHalalas.hashCode +
        refundedVatHalalas.hashCode +
        netVatHalalas.hashCode;

  factory VatReportRowResponseDto.fromJson(Map<String, dynamic> json) => _$VatReportRowResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VatReportRowResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

