//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'update_cart_item_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateCartItemDto {
  /// Returns a new [UpdateCartItemDto] instance.
  UpdateCartItemDto({

    required  this.quantity,

     this.cookDishId,
  });

      /// The new quantity, 1 to 99. Sending the same quantity accepts a changed price (clears PRICE_CHANGED).
          // minimum: 1
          // maximum: 99
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// The line’s new cook option («اطبخها لي», `cookOptions[].dishId`); null: not cooked any more; left out: unchanged. OPTION_NOT_IN_PRODUCT when the product does not offer it; FEATURE_DISABLED while kitchens are off; COOKING_CART_ISOLATED when it would mix cooking and other lines.
  @JsonKey(
    
    name: r'cookDishId',
    required: false,
    includeIfNull: false,
  )


  final String? cookDishId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateCartItemDto &&
      other.quantity == quantity &&
      other.cookDishId == cookDishId;

    @override
    int get hashCode =>
        quantity.hashCode +
        (cookDishId == null ? 0 : cookDishId.hashCode);

  factory UpdateCartItemDto.fromJson(Map<String, dynamic> json) => _$UpdateCartItemDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateCartItemDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

