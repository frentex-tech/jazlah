//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/complaint_assignee_response_dto.dart';
import 'package:jazla_api/src/model/complaint_customer_response_dto.dart';
import 'package:jazla_api/src/model/complaint_order_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_complaint_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminComplaintResponseDto {
  /// Returns a new [AdminComplaintResponseDto] instance.
  AdminComplaintResponseDto({

    required  this.id,

    required  this.number,

    required  this.reason,

    required  this.priority,

    required  this.status,

    required  this.text,

    required  this.photoUrls,

    required  this.customer,

    required  this.order,

    required  this.assignee,

    required  this.replyToCustomer,

    required  this.note,

    required  this.refundHalalas,

    required  this.refundDestination,

    required  this.createdAt,

    required  this.resolvedAt,

    required  this.resolvedBy,
  });

      /// The complaint (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its number.
  @JsonKey(
    
    name: r'number',
    required: true,
    includeIfNull: false,
  )


  final String number;



      /// What it is about.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminComplaintResponseDtoReasonEnum.unknownDefaultOpenApi,
  )


  final AdminComplaintResponseDtoReasonEnum reason;



      /// `urgent` once escalated.
  @JsonKey(
    
    name: r'priority',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminComplaintResponseDtoPriorityEnum.unknownDefaultOpenApi,
  )


  final AdminComplaintResponseDtoPriorityEnum priority;



      /// Where it stands.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminComplaintResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final AdminComplaintResponseDtoStatusEnum status;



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



      /// Who complained.
  @JsonKey(
    
    name: r'customer',
    required: true,
    includeIfNull: false,
  )


  final ComplaintCustomerResponseDto customer;



      /// The order.
  @JsonKey(
    
    name: r'order',
    required: true,
    includeIfNull: false,
  )


  final ComplaintOrderResponseDto order;



      /// Who handles it; null when nobody is assigned.
  @JsonKey(
    
    name: r'assignee',
    required: true,
    includeIfNull: true,
  )


  final ComplaintAssigneeResponseDto? assignee;



      /// The answer the customer sees; null while pending.
  @JsonKey(
    
    name: r'replyToCustomer',
    required: true,
    includeIfNull: true,
  )


  final String? replyToCustomer;



      /// The internal note; null if none.
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: true,
  )


  final String? note;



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
  unknownEnumValue: AdminComplaintResponseDtoRefundDestinationEnum.unknownDefaultOpenApi,
  )


  final AdminComplaintResponseDtoRefundDestinationEnum? refundDestination;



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



      /// Who resolved or rejected it; null while pending.
  @JsonKey(
    
    name: r'resolvedBy',
    required: true,
    includeIfNull: true,
  )


  final ComplaintAssigneeResponseDto? resolvedBy;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminComplaintResponseDto &&
      other.id == id &&
      other.number == number &&
      other.reason == reason &&
      other.priority == priority &&
      other.status == status &&
      other.text == text &&
      other.photoUrls == photoUrls &&
      other.customer == customer &&
      other.order == order &&
      other.assignee == assignee &&
      other.replyToCustomer == replyToCustomer &&
      other.note == note &&
      other.refundHalalas == refundHalalas &&
      other.refundDestination == refundDestination &&
      other.createdAt == createdAt &&
      other.resolvedAt == resolvedAt &&
      other.resolvedBy == resolvedBy;

    @override
    int get hashCode =>
        id.hashCode +
        number.hashCode +
        reason.hashCode +
        priority.hashCode +
        status.hashCode +
        text.hashCode +
        photoUrls.hashCode +
        customer.hashCode +
        order.hashCode +
        (assignee == null ? 0 : assignee.hashCode) +
        (replyToCustomer == null ? 0 : replyToCustomer.hashCode) +
        (note == null ? 0 : note.hashCode) +
        refundHalalas.hashCode +
        (refundDestination == null ? 0 : refundDestination.hashCode) +
        createdAt.hashCode +
        (resolvedAt == null ? 0 : resolvedAt.hashCode) +
        (resolvedBy == null ? 0 : resolvedBy.hashCode);

  factory AdminComplaintResponseDto.fromJson(Map<String, dynamic> json) => _$AdminComplaintResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminComplaintResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// What it is about.
enum AdminComplaintResponseDtoReasonEnum {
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

const AdminComplaintResponseDtoReasonEnum(this.value);

final String value;

@override
String toString() => value;
}


/// `urgent` once escalated.
enum AdminComplaintResponseDtoPriorityEnum {
    /// `urgent` once escalated.
@JsonValue(r'normal')
normal(r'normal'),
    /// `urgent` once escalated.
@JsonValue(r'urgent')
urgent(r'urgent'),
    /// `urgent` once escalated.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminComplaintResponseDtoPriorityEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Where it stands.
enum AdminComplaintResponseDtoStatusEnum {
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

const AdminComplaintResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
enum AdminComplaintResponseDtoRefundDestinationEnum {
    /// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
@JsonValue(r'card')
card(r'card'),
    /// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
@JsonValue(r'wallet')
wallet(r'wallet'),
    /// Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminComplaintResponseDtoRefundDestinationEnum(this.value);

final String value;

@override
String toString() => value;
}


