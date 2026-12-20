//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_rating_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminRatingResponseDto {
  /// Returns a new [AdminRatingResponseDto] instance.
  AdminRatingResponseDto({

    required  this.id,

    required  this.orderId,

    required  this.orderNumber,

    required  this.vendorId,

    required  this.customerId,

    required  this.authorName,

    required  this.orderStars,

    required  this.vendorStars,

    required  this.deliveryStars,

    required  this.comment,

    required  this.isHidden,

    required  this.hiddenReason,

    required  this.hiddenAt,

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



      /// The order’s number.
  @JsonKey(
    
    name: r'orderNumber',
    required: true,
    includeIfNull: false,
  )


  final String orderNumber;



      /// The order’s store.
  @JsonKey(
    
    name: r'vendorId',
    required: true,
    includeIfNull: false,
  )


  final String vendorId;



      /// The customer who rated.
  @JsonKey(
    
    name: r'customerId',
    required: true,
    includeIfNull: false,
  )


  final String customerId;



      /// The name the public review shows.
  @JsonKey(
    
    name: r'authorName',
    required: true,
    includeIfNull: false,
  )


  final String authorName;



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



      /// The comment, also when hidden; null when none was written.
  @JsonKey(
    
    name: r'comment',
    required: true,
    includeIfNull: true,
  )


  final String? comment;



      /// Hidden: the comment no longer shows publicly; the stars still count.
  @JsonKey(
    
    name: r'isHidden',
    required: true,
    includeIfNull: false,
  )


  final bool isHidden;



      /// Why it was hidden; null unless hidden.
  @JsonKey(
    
    name: r'hiddenReason',
    required: true,
    includeIfNull: true,
  )


  final String? hiddenReason;



      /// When it was hidden; null unless hidden.
  @JsonKey(
    
    name: r'hiddenAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? hiddenAt;



      /// When it was rated.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminRatingResponseDto &&
      other.id == id &&
      other.orderId == orderId &&
      other.orderNumber == orderNumber &&
      other.vendorId == vendorId &&
      other.customerId == customerId &&
      other.authorName == authorName &&
      other.orderStars == orderStars &&
      other.vendorStars == vendorStars &&
      other.deliveryStars == deliveryStars &&
      other.comment == comment &&
      other.isHidden == isHidden &&
      other.hiddenReason == hiddenReason &&
      other.hiddenAt == hiddenAt &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        orderId.hashCode +
        orderNumber.hashCode +
        vendorId.hashCode +
        customerId.hashCode +
        authorName.hashCode +
        orderStars.hashCode +
        vendorStars.hashCode +
        (deliveryStars == null ? 0 : deliveryStars.hashCode) +
        (comment == null ? 0 : comment.hashCode) +
        isHidden.hashCode +
        (hiddenReason == null ? 0 : hiddenReason.hashCode) +
        (hiddenAt == null ? 0 : hiddenAt.hashCode) +
        createdAt.hashCode;

  factory AdminRatingResponseDto.fromJson(Map<String, dynamic> json) => _$AdminRatingResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminRatingResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

