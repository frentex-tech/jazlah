//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'product_cook_option_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ProductCookOptionResponseDto {
  /// Returns a new [ProductCookOptionResponseDto] instance.
  ProductCookOptionResponseDto({

    required  this.dishId,

    required  this.name,

    required  this.servesPeople,

    required  this.extraPriceHalalas,

    required  this.isActive,
  });

      /// The dish id (UUID).
  @JsonKey(
    
    name: r'dishId',
    required: true,
    includeIfNull: false,
  )


  final String dishId;



      /// The dish name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// How many people one unit serves.
  @JsonKey(
    
    name: r'servesPeople',
    required: true,
    includeIfNull: false,
  )


  final num servesPeople;



      /// The extra per unit, in halalas, VAT included.
  @JsonKey(
    
    name: r'extraPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final num extraPriceHalalas;



      /// Whether the dish is active; customers are offered it only then, and only while an active kitchen cooks it.
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ProductCookOptionResponseDto &&
      other.dishId == dishId &&
      other.name == name &&
      other.servesPeople == servesPeople &&
      other.extraPriceHalalas == extraPriceHalalas &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        dishId.hashCode +
        name.hashCode +
        servesPeople.hashCode +
        extraPriceHalalas.hashCode +
        isActive.hashCode;

  factory ProductCookOptionResponseDto.fromJson(Map<String, dynamic> json) => _$ProductCookOptionResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ProductCookOptionResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

