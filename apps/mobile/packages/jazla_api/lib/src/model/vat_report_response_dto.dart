//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/vat_report_row_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vat_report_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VatReportResponseDto {
  /// Returns a new [VatReportResponseDto] instance.
  VatReportResponseDto({

    required  this.rows,

    required  this.orders,

    required  this.totalHalalas,

    required  this.vatHalalas,
  });

      /// Every day of the range, in order.
  @JsonKey(
    
    name: r'rows',
    required: true,
    includeIfNull: false,
  )


  final List<VatReportRowResponseDto> rows;



      /// Orders in the range.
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



      /// Their VAT.
  @JsonKey(
    
    name: r'vatHalalas',
    required: true,
    includeIfNull: false,
  )


  final int vatHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VatReportResponseDto &&
      other.rows == rows &&
      other.orders == orders &&
      other.totalHalalas == totalHalalas &&
      other.vatHalalas == vatHalalas;

    @override
    int get hashCode =>
        rows.hashCode +
        orders.hashCode +
        totalHalalas.hashCode +
        vatHalalas.hashCode;

  factory VatReportResponseDto.fromJson(Map<String, dynamic> json) => _$VatReportResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VatReportResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

