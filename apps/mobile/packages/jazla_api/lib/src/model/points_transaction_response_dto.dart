//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/points_transaction_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'points_transaction_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PointsTransactionResponseDto {
  /// Returns a new [PointsTransactionResponseDto] instance.
  PointsTransactionResponseDto({

    required  this.id,

    required  this.type,

    required  this.points,

    required  this.balanceAfterPoints,

    required  this.orderId,

    required  this.orderNumber,

    required  this.orderAmountHalalas,

    required  this.note,

    required  this.expiresAt,

    required  this.createdAt,
  });

      /// The movement (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Why it moved.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PointsTransactionType.unknownDefaultOpenApi,
  )


  final PointsTransactionType type;



      /// How many points: positive added, negative taken.
  @JsonKey(
    
    name: r'points',
    required: true,
    includeIfNull: false,
  )


  final int points;



      /// The balance after it.
  @JsonKey(
    
    name: r'balanceAfterPoints',
    required: true,
    includeIfNull: false,
  )


  final int balanceAfterPoints;



      /// The order it is about (earn, redeem, reversal); null otherwise.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: true,
  )


  final String? orderId;



      /// The number of the order it is about, as the customer sees it; null when it is about no order.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: true,
  )


  final String? orderNumber;



      /// That order’s total, VAT included, in halalas; null when it is about no order.
  @JsonKey(
    
    name: r'orderAmountHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? orderAmountHalalas;



      /// The admin’s reason for an adjustment; null otherwise.
  @JsonKey(
    
    name: r'note',
    required: true,
    includeIfNull: true,
  )


  final String? note;



      /// When these points expire (UTC), for points added; null for points taken.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? expiresAt;



      /// When (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PointsTransactionResponseDto &&
      other.id == id &&
      other.type == type &&
      other.points == points &&
      other.balanceAfterPoints == balanceAfterPoints &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.orderAmountHalalas == orderAmountHalalas &&
      other.note == note &&
      other.expiresAt == expiresAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        type.hashCode +
        points.hashCode +
        balanceAfterPoints.hashCode +
        (orderId == null ? 0 : orderId.hashCode) +
        (orderNumber == null ? 0 : orderNumber.hashCode) +
        (orderAmountHalalas == null ? 0 : orderAmountHalalas.hashCode) +
        (note == null ? 0 : note.hashCode) +
        (expiresAt == null ? 0 : expiresAt.hashCode) +
        createdAt.hashCode;

  factory PointsTransactionResponseDto.fromJson(Map<String, dynamic> json) => _$PointsTransactionResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PointsTransactionResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

