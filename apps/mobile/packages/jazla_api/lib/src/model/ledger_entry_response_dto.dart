//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'ledger_entry_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class LedgerEntryResponseDto {
  /// Returns a new [LedgerEntryResponseDto] instance.
  LedgerEntryResponseDto({

    required  this.id,

    required  this.kind,

    required  this.orderId,

    required  this.orderNumber,

    required  this.reference,

    required  this.salesHalalas,

    required  this.commissionHalalas,

    required  this.netHalalas,

    required  this.balanceAfterHalalas,

    required  this.settled,

    required  this.createdAt,
  });

      /// The entry.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// `sale`: a delivered or collected order, or a visit earning (a visit fee, a lapsed fee credit or a forfeited animal deposit; no order); `refund`: a refund after delivery; `payout`: a transfer to the store; `adjustment`: an admin correction.
  @JsonKey(
    
    name: r'kind',
    required: true,
    includeIfNull: false,
  unknownEnumValue: LedgerEntryResponseDtoKindEnum.unknownDefaultOpenApi,
  )


  final LedgerEntryResponseDtoKindEnum kind;



      /// The order of a sale or a refund; null otherwise.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: true,
  )


  final String? orderId;



      /// That order’s number; null without an order.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: true,
  )


  final String? orderNumber;



      /// What else it refers to: the payout number of a payout, the reason of a refund (a complaint `C-2031`, or a cancel note), the booking `VS-1001` or animal `AN-000123` of a visit earning; null for an order sale.
  @JsonKey(
    
    name: r'reference',
    required: true,
    includeIfNull: true,
  )


  final String? reference;



      /// The sales it records, net of VAT: positive for a sale, negative for a refund, 0 for a payout.
  @JsonKey(
    
    name: r'salesHalalas',
    required: true,
    includeIfNull: false,
  )


  final int salesHalalas;



      /// Jazlah’s commission it records: negative for a sale (taken), positive for a refund (given back), 0 for a payout.
  @JsonKey(
    
    name: r'commissionHalalas',
    required: true,
    includeIfNull: false,
  )


  final int commissionHalalas;



      /// What it changes in the balance: sales plus commission for a sale or refund, minus the amount for a payout.
  @JsonKey(
    
    name: r'netHalalas',
    required: true,
    includeIfNull: false,
  )


  final int netHalalas;



      /// The store’s balance right after it.
  @JsonKey(
    
    name: r'balanceAfterHalalas',
    required: true,
    includeIfNull: false,
  )


  final int balanceAfterHalalas;



      /// True once a paid payout covers it (badge «مكتمل»); false while it waits for the next payout («قيد التسوية»).
  @JsonKey(
    
    name: r'settled',
    required: true,
    includeIfNull: false,
  )


  final bool settled;



      /// When it was recorded (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is LedgerEntryResponseDto &&
      other.id == id &&
      other.kind == kind &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.reference == reference &&
      other.salesHalalas == salesHalalas &&
      other.commissionHalalas == commissionHalalas &&
      other.netHalalas == netHalalas &&
      other.balanceAfterHalalas == balanceAfterHalalas &&
      other.settled == settled &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        kind.hashCode +
        (orderId == null ? 0 : orderId.hashCode) +
        (orderNumber == null ? 0 : orderNumber.hashCode) +
        (reference == null ? 0 : reference.hashCode) +
        salesHalalas.hashCode +
        commissionHalalas.hashCode +
        netHalalas.hashCode +
        balanceAfterHalalas.hashCode +
        settled.hashCode +
        createdAt.hashCode;

  factory LedgerEntryResponseDto.fromJson(Map<String, dynamic> json) => _$LedgerEntryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$LedgerEntryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `sale`: a delivered or collected order, or a visit earning (a visit fee, a lapsed fee credit or a forfeited animal deposit; no order); `refund`: a refund after delivery; `payout`: a transfer to the store; `adjustment`: an admin correction.
enum LedgerEntryResponseDtoKindEnum {
    /// `sale`: a delivered or collected order, or a visit earning (a visit fee, a lapsed fee credit or a forfeited animal deposit; no order); `refund`: a refund after delivery; `payout`: a transfer to the store; `adjustment`: an admin correction.
@JsonValue(r'sale')
sale(r'sale'),
    /// `sale`: a delivered or collected order, or a visit earning (a visit fee, a lapsed fee credit or a forfeited animal deposit; no order); `refund`: a refund after delivery; `payout`: a transfer to the store; `adjustment`: an admin correction.
@JsonValue(r'refund')
refund(r'refund'),
    /// `sale`: a delivered or collected order, or a visit earning (a visit fee, a lapsed fee credit or a forfeited animal deposit; no order); `refund`: a refund after delivery; `payout`: a transfer to the store; `adjustment`: an admin correction.
@JsonValue(r'payout')
payout(r'payout'),
    /// `sale`: a delivered or collected order, or a visit earning (a visit fee, a lapsed fee credit or a forfeited animal deposit; no order); `refund`: a refund after delivery; `payout`: a transfer to the store; `adjustment`: an admin correction.
@JsonValue(r'adjustment')
adjustment(r'adjustment'),
    /// `sale`: a delivered or collected order, or a visit earning (a visit fee, a lapsed fee credit or a forfeited animal deposit; no order); `refund`: a refund after delivery; `payout`: a transfer to the store; `adjustment`: an admin correction.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const LedgerEntryResponseDtoKindEnum(this.value);

final String value;

@override
String toString() => value;
}


