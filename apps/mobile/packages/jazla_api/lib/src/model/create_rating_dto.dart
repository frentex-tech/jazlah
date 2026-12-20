//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'create_rating_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateRatingDto {
  /// Returns a new [CreateRatingDto] instance.
  CreateRatingDto({

    required  this.orderStars,

    required  this.vendorStars,

     this.deliveryStars,

     this.comment,
  });

      /// The order itself, 1 to 5: counts in the average of each product in it.
          // minimum: 1
          // maximum: 5
  @JsonKey(
    
    name: r'orderStars',
    required: true,
    includeIfNull: false,
  )


  final int orderStars;



      /// The store, 1 to 5: counts in the store’s average.
          // minimum: 1
          // maximum: 5
  @JsonKey(
    
    name: r'vendorStars',
    required: true,
    includeIfNull: false,
  )


  final int vendorStars;



      /// The delivery, 1 to 5. Leave out for a pickup order.
          // minimum: 1
          // maximum: 5
  @JsonKey(
    
    name: r'deliveryStars',
    required: false,
    includeIfNull: false,
  )


  final int? deliveryStars;



      /// Optional comment, 1 to 500 characters after trimming; shown publicly unless an admin hides it.
  @JsonKey(
    
    name: r'comment',
    required: false,
    includeIfNull: false,
  )


  final String? comment;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateRatingDto &&
      other.orderStars == orderStars &&
      other.vendorStars == vendorStars &&
      other.deliveryStars == deliveryStars &&
      other.comment == comment;

    @override
    int get hashCode =>
        orderStars.hashCode +
        vendorStars.hashCode +
        deliveryStars.hashCode +
        comment.hashCode;

  factory CreateRatingDto.fromJson(Map<String, dynamic> json) => _$CreateRatingDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateRatingDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

