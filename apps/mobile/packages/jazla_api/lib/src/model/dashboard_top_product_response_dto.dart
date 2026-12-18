//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'dashboard_top_product_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DashboardTopProductResponseDto {
  /// Returns a new [DashboardTopProductResponseDto] instance.
  DashboardTopProductResponseDto({

    required  this.productId,

    required  this.name,

    required  this.quantity,

    required  this.netSalesHalalas,
  });

      /// The product (UUID).
  @JsonKey(
    
    name: r'productId',
    required: true,
    includeIfNull: false,
  )


  final String productId;



      /// Its name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// Units sold.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// Its sales net of refunds, in halalas.
  @JsonKey(
    
    name: r'netSalesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int netSalesHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DashboardTopProductResponseDto &&
      other.productId == productId &&
      other.name == name &&
      other.quantity == quantity &&
      other.netSalesHalalas == netSalesHalalas;

    @override
    int get hashCode =>
        productId.hashCode +
        name.hashCode +
        quantity.hashCode +
        netSalesHalalas.hashCode;

  factory DashboardTopProductResponseDto.fromJson(Map<String, dynamic> json) => _$DashboardTopProductResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DashboardTopProductResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

