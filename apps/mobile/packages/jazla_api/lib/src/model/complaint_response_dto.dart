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

    required  this.reason,

    required  this.text,

    required  this.photoUrls,

    required  this.status,

    required  this.replyToCustomer,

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
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ComplaintResponseDtoReasonEnum.unknownDefaultOpenApi,
  )


  final ComplaintResponseDtoReasonEnum reason;



      /// What the customer wrote.
  @JsonKey(
    
    name: r'text',
    required: true,
    includeIfNull: false,
  )


  final String text;



      /// The photos, short-lived links.
  @JsonKey(
    
    name: r'photoUrls',
    required: true,
    includeIfNull: false,
  )


  final List<String> photoUrls;



      /// Where it stands.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ComplaintResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final ComplaintResponseDtoStatusEnum status;



      /// Jazlah’s answer; null while pending.
  @JsonKey(
    
    name: r'replyToCustomer',
    required: true,
    includeIfNull: true,
  )


  final String? replyToCustomer;



      /// The refund given, in halalas; 0 for none.
  @JsonKey(
    
    name: r'refundHalalas',
    required: true,
    includeIfNull: false,
  )


  final int refundHalalas;



      /// Where the refund went; null with no refund.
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



      /// When it was resolved or rejected (UTC); null while pending.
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
      other.reason == reason &&
      other.text == text &&
      other.photoUrls == photoUrls &&
      other.status == status &&
      other.replyToCustomer == replyToCustomer &&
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
        reason.hashCode +
        text.hashCode +
        photoUrls.hashCode +
        status.hashCode +
        (replyToCustomer == null ? 0 : replyToCustomer.hashCode) +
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
enum ComplaintResponseDtoReasonEnum {
    /// What it is about.
@JsonValue(r'quality')
quality(r'quality'),
    /// What it is about.
@JsonValue(r'missing')
missing(r'missing'),
    /// What it is about.
@JsonValue(r'wrong')
wrong(r'wrong'),
    /// What it is about.
@JsonValue(r'late')
late_(r'late'),
    /// What it is about.
@JsonValue(r'other')
other(r'other'),
    /// What it is about.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ComplaintResponseDtoReasonEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Where it stands.
enum ComplaintResponseDtoStatusEnum {
    /// Where it stands.
@JsonValue(r'pending')
pending(r'pending'),
    /// Where it stands.
@JsonValue(r'resolved')
resolved(r'resolved'),
    /// Where it stands.
@JsonValue(r'rejected')
rejected(r'rejected'),
    /// Where it stands.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ComplaintResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Where the refund went; null with no refund.
enum ComplaintResponseDtoRefundDestinationEnum {
    /// Where the refund went; null with no refund.
@JsonValue(r'card')
card(r'card'),
    /// Where the refund went; null with no refund.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// Where the refund went; null with no refund.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ComplaintResponseDtoRefundDestinationEnum(this.value);

final String value;

@override
String toString() => value;
}


