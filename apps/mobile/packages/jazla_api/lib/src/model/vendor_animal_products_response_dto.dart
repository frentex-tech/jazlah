//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/vendor_animal_product_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'vendor_animal_products_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VendorAnimalProductsResponseDto {
  /// Returns a new [VendorAnimalProductsResponseDto] instance.
  VendorAnimalProductsResponseDto({

    required  this.items,
  });

      /// The products.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<VendorAnimalProductResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VendorAnimalProductsResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory VendorAnimalProductsResponseDto.fromJson(Map<String, dynamic> json) => _$VendorAnimalProductsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VendorAnimalProductsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

