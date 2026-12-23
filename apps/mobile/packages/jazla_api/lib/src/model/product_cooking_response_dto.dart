//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/product_cook_option_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'product_cooking_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ProductCookingResponseDto {
  /// Returns a new [ProductCookingResponseDto] instance.
  ProductCookingResponseDto({

    required  this.productId,

    required  this.cookOptions,
  });

      /// The product id (UUID).
  @JsonKey(
    
    name: r'productId',
    required: true,
    includeIfNull: false,
  )


  final String productId;



      /// Every cook option stored, by dish name; empty: none.
  @JsonKey(
    
    name: r'cookOptions',
    required: true,
    includeIfNull: false,
  )


  final List<ProductCookOptionResponseDto> cookOptions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ProductCookingResponseDto &&
      other.productId == productId &&
      other.cookOptions == cookOptions;

    @override
    int get hashCode =>
        productId.hashCode +
        cookOptions.hashCode;

  factory ProductCookingResponseDto.fromJson(Map<String, dynamic> json) => _$ProductCookingResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ProductCookingResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

