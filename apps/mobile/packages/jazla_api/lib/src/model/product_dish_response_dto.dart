//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'product_dish_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ProductDishResponseDto {
  /// Returns a new [ProductDishResponseDto] instance.
  ProductDishResponseDto({

    required  this.id,

    required  this.name,
  });

      /// The dish id (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The dish name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ProductDishResponseDto &&
      other.id == id &&
      other.name == name;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode;

  factory ProductDishResponseDto.fromJson(Map<String, dynamic> json) => _$ProductDishResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ProductDishResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

