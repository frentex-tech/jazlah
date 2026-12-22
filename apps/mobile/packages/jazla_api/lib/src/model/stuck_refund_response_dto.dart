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

  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



  @JsonKey(
    
    name: r'userId',
    required: true,
    includeIfNull: false,
  )


  final String userId;



          // minimum: 1
  @JsonKey(
    
    name: r'amountHalalas',
    required: true,
    includeIfNull: false,
  )


  final int amountHalalas;



  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: StuckRefundResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final StuckRefundResponseDtoStatusEnum status;



  @JsonKey(
    
    name: r'overdue',
    required: true,
    includeIfNull: false,
  )


  final bool overdue;



  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;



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


enum StuckRefundResponseDtoStatusEnum {
@JsonValue(r'pending')
pending(r'pending'),
@JsonValue(r'failed')
failed(r'failed'),
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const StuckRefundResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


