//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'rating_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RatingResponseDto {
  /// Returns a new [RatingResponseDto] instance.
  RatingResponseDto({

    required  this.id,

    required  this.orderId,

    required  this.orderStars,

    required  this.vendorStars,

    required  this.deliveryStars,

    required  this.comment,

    required  this.createdAt,
  });

      /// The rating’s id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The rated order.
  @JsonKey(
    
    name: r'orderId',
    required: true,
    includeIfNull: false,
  )


  final String orderId;



      /// The order, 1 to 5.
  @JsonKey(
    
    name: r'orderStars',
    required: true,
    includeIfNull: false,
  )


  final int orderStars;



      /// The store, 1 to 5.
  @JsonKey(
    
    name: r'vendorStars',
    required: true,
    includeIfNull: false,
  )


  final int vendorStars;



      /// The delivery, 1 to 5; null when not given (pickup).
  @JsonKey(
    
    name: r'deliveryStars',
    required: true,
    includeIfNull: true,
  )


  final int? deliveryStars;



      /// The comment; null when none was written.
  @JsonKey(
    
    name: r'comment',
    required: true,
    includeIfNull: true,
  )


  final String? comment;



      /// When it was rated.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RatingResponseDto &&
      other.id == id &&
      other.orderId == orderId &&
      other.orderStars == orderStars &&
      other.vendorStars == vendorStars &&
      other.deliveryStars == deliveryStars &&
      other.comment == comment &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        orderId.hashCode +
        orderStars.hashCode +
        vendorStars.hashCode +
        (deliveryStars == null ? 0 : deliveryStars.hashCode) +
        (comment == null ? 0 : comment.hashCode) +
        createdAt.hashCode;

  factory RatingResponseDto.fromJson(Map<String, dynamic> json) => _$RatingResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RatingResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

