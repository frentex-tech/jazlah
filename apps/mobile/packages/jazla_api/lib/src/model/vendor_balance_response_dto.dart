//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_balance_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorBalanceResponseDto {
  /// Returns a new [VendorBalanceResponseDto] instance.
  VendorBalanceResponseDto({

    required  this.vendorId,

    required  this.vendorName,

    required  this.salesHalalas,

    required  this.commissionHalalas,

    required  this.balanceHalalas,

    required  this.status,
  });

      /// The store.
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// The store’s name.
  @JsonKey(
    
    name: r'vendorName',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto vendorName;



      /// All its sales so far, net of VAT, minus refunds after delivery.
  @JsonKey(
    
    name: r'salesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int salesHalalas;



      /// All Jazlah’s commission on them so far.
  @JsonKey(
    
    name: r'commissionHalalas',
    required: true,
    includeIfNull: false,
  )


  final int commissionHalalas;



      /// What Jazlah owes it now: every ledger entry summed (sales minus commission, refunds and payouts).
  @JsonKey(
    
    name: r'balanceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int balanceHalalas;



      /// `ready`: a positive balance of an active store; `on_hold`: the store is suspended; `nothing_due`: zero or less.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: VendorBalanceResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final VendorBalanceResponseDtoStatusEnum status;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorBalanceResponseDto &&
      other.vendorId == vendorId &&
      other.vendorName == vendorName &&
      other.salesHalalas == salesHalalas &&
      other.commissionHalalas == commissionHalalas &&
      other.balanceHalalas == balanceHalalas &&
      other.status == status;

    @override
    int get hashCode =>
        vendorId.hashCode +
        vendorName.hashCode +
        salesHalalas.hashCode +
        commissionHalalas.hashCode +
        balanceHalalas.hashCode +
        status.hashCode;

  factory VendorBalanceResponseDto.fromJson(Map<String, dynamic> json) => _$VendorBalanceResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorBalanceResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `ready`: a positive balance of an active store; `on_hold`: the store is suspended; `nothing_due`: zero or less.
enum VendorBalanceResponseDtoStatusEnum {
    /// `ready`: a positive balance of an active store; `on_hold`: the store is suspended; `nothing_due`: zero or less.
@JsonValue(r'ready')
ready(r'ready'),
    /// `ready`: a positive balance of an active store; `on_hold`: the store is suspended; `nothing_due`: zero or less.
@JsonValue(r'on_hold')
onHold(r'on_hold'),
    /// `ready`: a positive balance of an active store; `on_hold`: the store is suspended; `nothing_due`: zero or less.
@JsonValue(r'nothing_due')
nothingDue(r'nothing_due'),
    /// `ready`: a positive balance of an active store; `on_hold`: the store is suspended; `nothing_due`: zero or less.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const VendorBalanceResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


