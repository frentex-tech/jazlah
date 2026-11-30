//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'dashboard_top_vendor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DashboardTopVendorResponseDto {
  /// Returns a new [DashboardTopVendorResponseDto] instance.
  DashboardTopVendorResponseDto({

    required  this.vendorId,

    required  this.name,

    required  this.salesHalalas,

    required  this.orders,
  });

      /// The store (UUID).
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// The store’s name now.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// Its sales over the window, in halalas: totals of its orders placed in the window, not cancelled, returned or unpaid.
  @JsonKey(
    
    name: r'salesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int salesHalalas;



      /// The orders those sales come from.
  @JsonKey(
    
    name: r'orders',
    required: true,
    includeIfNull: false,
  )


  final int orders;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DashboardTopVendorResponseDto &&
      other.vendorId == vendorId &&
      other.name == name &&
      other.salesHalalas == salesHalalas &&
      other.orders == orders;

    @override
    int get hashCode =>
        vendorId.hashCode +
        name.hashCode +
        salesHalalas.hashCode +
        orders.hashCode;

  factory DashboardTopVendorResponseDto.fromJson(Map<String, dynamic> json) => _$DashboardTopVendorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DashboardTopVendorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

