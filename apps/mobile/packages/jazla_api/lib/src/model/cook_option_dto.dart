//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cook_option_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookOptionDto {
  /// Returns a new [CookOptionDto] instance.
  CookOptionDto({

    required  this.dishId,

    required  this.extraPriceHalalas,
  });

      /// The dish (from GET /v1/admin/dishes); an unknown one is NOT_FOUND, each once.
  @JsonKey(
    
    name: r'dishId',
    required: true,
    includeIfNull: false,
  )


  final String dishId;



      /// The extra per unit for cooking it as this dish, in halalas, VAT included (`6000` is 60.00 SAR), 0 to 10,000,000; multiplied by the quantity.
          // minimum: 0
          // maximum: 10000000
  @JsonKey(
    
    name: r'extraPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final num extraPriceHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookOptionDto &&
      other.dishId == dishId &&
      other.extraPriceHalalas == extraPriceHalalas;

    @override
    int get hashCode =>
        dishId.hashCode +
        extraPriceHalalas.hashCode;

  factory CookOptionDto.fromJson(Map<String, dynamic> json) => _$CookOptionDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookOptionDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

