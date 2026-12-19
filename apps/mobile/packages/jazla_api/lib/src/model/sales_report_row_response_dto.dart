//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'sales_report_row_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SalesReportRowResponseDto {
  /// Returns a new [SalesReportRowResponseDto] instance.
  SalesReportRowResponseDto({

    required  this.key,

    required  this.vendorName,

    required  this.orders,

    required  this.salesHalalas,

    required  this.commissionHalalas,
  });

      /// The Riyadh day (`yyyy-MM-dd`), or the store’s id.
  @JsonKey(
    
    name: r'key',
    required: true,
    includeIfNull: false,
  )


  final String key;



      /// The store’s name for a store row; null for a day.
  @JsonKey(
    
    name: r'vendorName',
    required: true,
    includeIfNull: true,
  )


  final LocalizedTextResponseDto? vendorName;



      /// Orders delivered or collected.
  @JsonKey(
    
    name: r'orders',
    required: true,
    includeIfNull: false,
  )


  final int orders;



      /// Sales net of VAT, minus refunds after delivery.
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





    @override
    bool operator ==(Object other) => identical(this, other) || other is SalesReportRowResponseDto &&
      other.key == key &&
      other.vendorName == vendorName &&
      other.orders == orders &&
      other.salesHalalas == salesHalalas &&
      other.commissionHalalas == commissionHalalas;

    @override
    int get hashCode =>
        key.hashCode +
        (vendorName == null ? 0 : vendorName.hashCode) +
        orders.hashCode +
        salesHalalas.hashCode +
        commissionHalalas.hashCode;

  factory SalesReportRowResponseDto.fromJson(Map<String, dynamic> json) => _$SalesReportRowResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$SalesReportRowResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

