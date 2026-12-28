//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'stuck_refund_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StuckRefundResponseDto {
  /// Returns a new [StuckRefundResponseDto] instance.
  StuckRefundResponseDto({

    required  this.id,

    required  this.orderId,

    required  this.userId,

    required  this.amountHalalas,

    required  this.status,

    required  this.overdue,

    required  this.reason,

    required  this.createdAt,
  });

      /// The refund ID.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The order ID.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



      /// The customer user ID.
  @JsonKey(
    
    name: r'userId',
    required: true,
    includeIfNull: false,
  )


  final String userId;



      /// Refund amount in halalas.
          // minimum: 1
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



      /// Current status of the stuck card refund.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StuckRefundResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final StuckRefundResponseDtoStatusEnum status;



      /// True when pending past the 24-hour overdue threshold.
  @JsonKey(
    
    name: r'overdue',
    required: true,
    includeIfNull: false,
  )


  final bool overdue;



      /// Reason recorded when the refund was created.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;



      /// When the refund was created (ISO 8601).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StuckRefundResponseDto &&
      other.id == id &&
      other.orderId == orderId &&
      other.userId == userId &&
      other.amountHalalas == amountHalalas &&
      other.status == status &&
      other.overdue == overdue &&
      other.reason == reason &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        orderId.hashCode +
        userId.hashCode +
        amountHalalas.hashCode +
        status.hashCode +
        overdue.hashCode +
        reason.hashCode +
        createdAt.hashCode;

  factory StuckRefundResponseDto.fromJson(Map<String, dynamic> json) => _$StuckRefundResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StuckRefundResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Current status of the stuck card refund.
enum StuckRefundResponseDtoStatusEnum {
    /// Current status of the stuck card refund.
@JsonValue(r'pending')
pending(r'pending'),
    /// Current status of the stuck card refund.
@JsonValue(r'failed')
failed(r'failed'),
    /// Current status of the stuck card refund.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const StuckRefundResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


