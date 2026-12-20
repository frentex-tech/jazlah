//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'complaint_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ComplaintResponseDto {
  /// Returns a new [ComplaintResponseDto] instance.
  ComplaintResponseDto({

    required  this.id,

    required  this.number,

    required  this.orderId,

    required  this.orderNumber,

    required  this.type,

    required  this.description,

    required  this.photoUrls,

    required  this.status,

    required  this.adminReply,

    required  this.refundHalalas,

    required  this.refundDestination,

    required  this.createdAt,

    required  this.resolvedAt,
  });

      /// The complaint (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its number, for talking to support.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// The order (UUID).
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



      /// The order number.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: false,
  )


  final String orderNumber;



      /// What it is about.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ComplaintResponseDtoTypeEnum.unknownDefaultOpenApi,
  )


  final ComplaintResponseDtoTypeEnum type;



      /// What the customer wrote.
  @JsonKey(
    
    name: r'description',
    required: true,
    includeIfNull: false,
  )


  final String description;



      /// The photos, short-lived links.
  @JsonKey(
    
    name: r'photoUrls',
    required: true,
    includeIfNull: false,
  )


  final List<String> photoUrls;



      /// `open` (nobody on it yet), `in_review`, `resolved` or `rejected`.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ComplaintResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final ComplaintResponseDtoStatusEnum status;



      /// Jazlah’s answer; null until resolved or rejected.
  @JsonKey(
    
    name: r'adminReply',
    required: true,
    includeIfNull: true,
  )


  final String? adminReply;



      /// The refund given, in halalas; 0 for none.
  @JsonKey(
    
    name: r'refundHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundHalalas;



      /// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
  @JsonKey(
    
    name: r'refundDestination',
    required: true,
    includeIfNull: true,
  unknownEnumValue: ComplaintResponseDtoRefundDestinationEnum.unknownDefaultOpenApi,
  )


  final ComplaintResponseDtoRefundDestinationEnum? refundDestination;



      /// When it was sent (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it was resolved or rejected (UTC); null until then.
  @JsonKey(
    
    name: r'resolvedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? resolvedAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ComplaintResponseDto &&
      other.id == id &&
      other.number == number &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.type == type &&
      other.description == description &&
      other.photoUrls == photoUrls &&
      other.status == status &&
      other.adminReply == adminReply &&
      other.refundHalalas == refundHalalas &&
      other.refundDestination == refundDestination &&
      other.createdAt == createdAt &&
      other.resolvedAt == resolvedAt;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        orderId.hashCode +
        orderNumber.hashCode +
        type.hashCode +
        description.hashCode +
        photoUrls.hashCode +
        status.hashCode +
        (adminReply == null ? 0 : adminReply.hashCode) +
        refundHalalas.hashCode +
        (refundDestination == null ? 0 : refundDestination.hashCode) +
        createdAt.hashCode +
        (resolvedAt == null ? 0 : resolvedAt.hashCode);

  factory ComplaintResponseDto.fromJson(Map<String, dynamic> json) => _$ComplaintResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ComplaintResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// What it is about.
enum ComplaintResponseDtoTypeEnum {
    /// What it is about.
@JsonValue(r'product_quality')
productQuality(r'product_quality'),
    /// What it is about.
@JsonValue(r'missing_items')
missingItems(r'missing_items'),
    /// What it is about.
@JsonValue(r'late_delivery')
lateDelivery(r'late_delivery'),
    /// What it is about.
@JsonValue(r'other')
other(r'other'),
    /// What it is about.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ComplaintResponseDtoTypeEnum(this.value);

final String value;

@override
String toString() => value;
}


/// `open` (nobody on it yet), `in_review`, `resolved` or `rejected`.
enum ComplaintResponseDtoStatusEnum {
    /// `open` (nobody on it yet), `in_review`, `resolved` or `rejected`.
@JsonValue(r'open')
open(r'open'),
    /// `open` (nobody on it yet), `in_review`, `resolved` or `rejected`.
@JsonValue(r'in_review')
inReview(r'in_review'),
    /// `open` (nobody on it yet), `in_review`, `resolved` or `rejected`.
@JsonValue(r'resolved')
resolved(r'resolved'),
    /// `open` (nobody on it yet), `in_review`, `resolved` or `rejected`.
@JsonValue(r'rejected')
rejected(r'rejected'),
    /// `open` (nobody on it yet), `in_review`, `resolved` or `rejected`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ComplaintResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
enum ComplaintResponseDtoRefundDestinationEnum {
    /// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
@JsonValue(r'card')
card(r'card'),
    /// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ComplaintResponseDtoRefundDestinationEnum(this.value);

final String value;

@override
String toString() => value;
}


