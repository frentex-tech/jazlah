//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/public_product_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_products_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionProductsResponseDto {
  /// Returns a new [OccasionProductsResponseDto] instance.
  OccasionProductsResponseDto({

    required  this.items,
  });

      /// The products, as the public product page shows them; empty while none is offered.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PublicProductResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionProductsResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory OccasionProductsResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionProductsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionProductsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

